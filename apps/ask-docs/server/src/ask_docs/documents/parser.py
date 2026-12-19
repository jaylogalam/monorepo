import io
import re
from dataclasses import dataclass

import docx
from docx.text.paragraph import Paragraph
from pypdf import PdfReader

TARGET_CHUNK_CHARS = 2000
MAX_CHUNK_CHARS = 2200
OVERLAP_CHARS = 200

_ATX_HEADING_RE = re.compile(r"^(#{1,6})\s+(.+?)\s*#*\s*$")
_FENCE_RE = re.compile(r"^\s*(```|~~~)")
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")


class DocumentParseError(Exception):
    """Raised when a document cannot be parsed or contains no extractable text."""


@dataclass(frozen=True)
class ParsedChunk:
    chunk_index: int
    content: str
    page_number: int | None
    heading: str | None


@dataclass(frozen=True)
class ParseResult:
    page_count: int | None
    chunks: list[ParsedChunk]


def _normalize_text(text: str) -> str:
    raw_lines = text.replace("\r\n", "\n").split("\n")
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in raw_lines]
    return re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()


def _split_oversized(text: str) -> list[str]:
    pieces: list[str] = []
    sentences = _SENTENCE_SPLIT_RE.split(text)
    current = ""
    for sentence in sentences:
        if len(sentence) > MAX_CHUNK_CHARS:
            if current:
                pieces.append(current)
                current = ""
            words = sentence.split(" ")
            buf = ""
            for word in words:
                if len(word) > MAX_CHUNK_CHARS:
                    if buf:
                        pieces.append(buf)
                        buf = ""
                    for i in range(0, len(word), TARGET_CHUNK_CHARS):
                        pieces.append(word[i : i + TARGET_CHUNK_CHARS])
                    continue
                candidate = f"{buf} {word}".strip() if buf else word
                if len(candidate) > TARGET_CHUNK_CHARS and buf:
                    pieces.append(buf)
                    buf = word
                else:
                    buf = candidate
            if buf:
                pieces.append(buf)
            continue

        candidate = f"{current} {sentence}".strip() if current else sentence
        if len(candidate) > TARGET_CHUNK_CHARS and current:
            pieces.append(current)
            current = sentence
        else:
            current = candidate
    if current:
        pieces.append(current)
    return pieces


def _tail_overlap(text: str) -> str:
    if len(text) <= OVERLAP_CHARS:
        return text
    tail = text[-OVERLAP_CHARS:]
    space = tail.find(" ")
    return tail[space + 1 :].strip() if space != -1 else tail.strip()


def _chunk_section(text: str) -> list[str]:
    cleaned = _normalize_text(text)
    if not cleaned:
        return []

    raw_paragraphs = [p.strip() for p in re.split(r"\n\s*\n", cleaned) if p.strip()]
    units: list[str] = []
    for para in raw_paragraphs:
        if len(para) <= MAX_CHUNK_CHARS:
            units.append(para)
        else:
            units.extend(_split_oversized(para))

    chunks: list[str] = []
    current = ""
    for unit in units:
        candidate = f"{current}\n\n{unit}" if current else unit
        if len(candidate) <= TARGET_CHUNK_CHARS:
            current = candidate
            continue
        if current:
            chunks.append(current)
            overlap = _tail_overlap(current)
            with_overlap = f"{overlap}\n\n{unit}" if overlap else unit
            current = with_overlap if len(with_overlap) <= MAX_CHUNK_CHARS else unit
        else:
            chunks.append(unit)
            current = ""
    if current:
        chunks.append(current)
    return chunks


def _parse_pdf(data: bytes) -> ParseResult:
    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted:
            raise DocumentParseError("This PDF couldn't be read")
        page_count = len(reader.pages)
        chunks: list[ParsedChunk] = []
        idx = 0
        for page_number, page in enumerate(reader.pages, start=1):
            text = page.extract_text() or ""
            for piece in _chunk_section(text):
                chunks.append(
                    ParsedChunk(
                        chunk_index=idx,
                        content=piece,
                        page_number=page_number,
                        heading=None,
                    )
                )
                idx += 1
    except DocumentParseError:
        raise
    except Exception:
        raise DocumentParseError("This PDF couldn't be read") from None

    if not chunks:
        raise DocumentParseError("This PDF has no text; scanned PDFs aren't supported")
    return ParseResult(page_count=page_count, chunks=chunks)


def _is_docx_heading(paragraph: Paragraph) -> bool:
    style = paragraph.style
    name = (style.name or "") if style is not None else ""
    return name.startswith("Heading") or name == "Title"


def _parse_docx(data: bytes) -> ParseResult:
    try:
        doc = docx.Document(io.BytesIO(data))
        sections: list[tuple[str | None, list[str]]] = []
        current_heading: str | None = None
        current_lines: list[str] = []

        def flush() -> None:
            if current_lines:
                sections.append((current_heading, list(current_lines)))
                current_lines.clear()

        for item in doc.iter_inner_content():
            if isinstance(item, Paragraph):
                text = item.text.strip()
                if not text:
                    continue
                if _is_docx_heading(item):
                    flush()
                    current_heading = text
                else:
                    current_lines.append(text)
            else:
                for row in item.rows:
                    cells = [c.text.strip() for c in row.cells if c.text.strip()]
                    if cells:
                        current_lines.append(" | ".join(cells))
        flush()
    except Exception:
        raise DocumentParseError("This DOCX file couldn't be read") from None

    chunks: list[ParsedChunk] = []
    idx = 0
    for heading, lines in sections:
        for piece in _chunk_section("\n\n".join(lines)):
            chunks.append(
                ParsedChunk(chunk_index=idx, content=piece, page_number=None, heading=heading)
            )
            idx += 1

    if not chunks:
        raise DocumentParseError("This document has no text")
    return ParseResult(page_count=None, chunks=chunks)


def _parse_markdown(data: bytes) -> ParseResult:
    text = data.decode("utf-8", errors="replace").replace("\r\n", "\n")
    sections: list[tuple[str | None, list[str]]] = []
    current_heading: str | None = None
    current_lines: list[str] = []
    in_fence = False

    def flush() -> None:
        if current_lines:
            sections.append((current_heading, list(current_lines)))
            current_lines.clear()

    for line in text.split("\n"):
        if _FENCE_RE.match(line):
            in_fence = not in_fence
            current_lines.append(line)
            continue
        if not in_fence:
            match = _ATX_HEADING_RE.match(line)
            if match:
                flush()
                current_heading = match.group(2).strip()
                continue
        current_lines.append(line)
    flush()

    chunks: list[ParsedChunk] = []
    idx = 0
    for heading, lines in sections:
        for piece in _chunk_section("\n".join(lines)):
            chunks.append(
                ParsedChunk(chunk_index=idx, content=piece, page_number=None, heading=heading)
            )
            idx += 1

    if not chunks:
        raise DocumentParseError("This document has no text")
    return ParseResult(page_count=None, chunks=chunks)


def _parse_txt(data: bytes) -> ParseResult:
    text = data.decode("utf-8", errors="replace")
    chunks = [
        ParsedChunk(chunk_index=idx, content=piece, page_number=None, heading=None)
        for idx, piece in enumerate(_chunk_section(text))
    ]
    if not chunks:
        raise DocumentParseError("This document has no text")
    return ParseResult(page_count=None, chunks=chunks)


def parse_document(data: bytes, file_type: str) -> ParseResult:
    if file_type == "pdf":
        return _parse_pdf(data)
    if file_type == "docx":
        return _parse_docx(data)
    if file_type == "md":
        return _parse_markdown(data)
    if file_type == "txt":
        return _parse_txt(data)
    raise DocumentParseError("Unsupported document type")

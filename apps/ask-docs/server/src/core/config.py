from functools import lru_cache
from typing import Annotated

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    database_url_unpooled: str
    neon_auth_url: str
    admin_emails: Annotated[list[str], NoDecode] = []
    web_origin: str
    web_origin_regex: str | None = None
    log_level: str = "INFO"

    gemini_api_key: str = ""
    groq_api_key: str = ""
    gemini_embedding_model: str = "gemini-embedding-2"
    gemini_answer_model: str = "gemini-3.5-flash-lite"
    groq_answer_model: str = "openai/gpt-oss-120b"
    groq_base_url: str = "https://api.groq.com/openai/v1"
    embedding_dimensions: int = 768
    answer_threshold: float = 0.55
    daily_member_answer_limit: int = 30
    daily_gemini_answer_limit: int = 500
    rpm_gemini_answer_limit: int = 15
    daily_groq_answer_limit: int = 100
    rpm_groq_answer_limit: int = 10
    daily_gemini_embed_limit: int = 1000
    rpm_gemini_embed_limit: int = 100

    s3_endpoint_url: str = ""
    s3_bucket: str = ""
    s3_access_key_id: str = ""
    s3_secret_access_key: str = ""
    s3_region: str = "auto"
    s3_presign_ttl_seconds: int = 300
    max_upload_bytes: int = 20 * 1024 * 1024
    max_documents: int = 1000
    embed_batch_size: int = 50

    @field_validator("admin_emails", mode="before")
    @classmethod
    def _split_emails(cls, value: object) -> object:
        if isinstance(value, str):
            return [e.strip().lower() for e in value.split(",") if e.strip()]
        return value

    @field_validator("neon_auth_url", "web_origin", mode="before")
    @classmethod
    def _strip_trailing_slash(cls, value: object) -> object:
        if isinstance(value, str):
            return value.rstrip("/")
        return value

    @field_validator("web_origin_regex", mode="before")
    @classmethod
    def _empty_to_none(cls, value: object) -> object:
        if isinstance(value, str):
            stripped = value.strip()
            return stripped or None
        return value

    @property
    def allowed_origins(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.web_origin.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()

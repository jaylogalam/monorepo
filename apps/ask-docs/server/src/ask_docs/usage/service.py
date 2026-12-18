from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from ask_docs.ask.quota import pt_today
from ask_docs.core.config import Settings
from ask_docs.usage.schemas import ProviderUsageOut, UsageOut, UserUsageOut


async def get_today_usage(session: AsyncSession, settings: Settings) -> UsageOut:
    today = pt_today()

    provider_rows = await session.execute(
        text("SELECT key, count FROM usage WHERE usage_date = :d AND scope = 'provider'"),
        {"d": today},
    )
    provider_counts = {str(key): int(count) for key, count in provider_rows.all()}

    provider_specs = (
        ("gemini", "Gemini answers", settings.daily_gemini_answer_limit),
        ("gemini_embed", "Gemini embeddings", settings.daily_gemini_embed_limit),
        ("groq", "Groq", settings.daily_groq_answer_limit),
    )
    providers = [
        ProviderUsageOut(
            key=key,
            label=label,
            used=(used := provider_counts.get(key, 0)),
            limit=limit,
            remaining=max(0, limit - used),
        )
        for key, label, limit in provider_specs
    ]

    user_rows = await session.execute(
        text(
            """
            SELECT m.id, m.email, u.count
            FROM usage u
            JOIN members m ON u.key = m.id::text
            WHERE u.usage_date = :d AND u.scope = 'member' AND u.count > 0
            ORDER BY u.count DESC, m.email ASC
            """
        ),
        {"d": today},
    )
    users = [
        UserUsageOut(
            member_id=str(member_id),
            email=str(email),
            used=int(count),
            limit=settings.daily_member_answer_limit,
        )
        for member_id, email, count in user_rows.all()
    ]

    return UsageOut(
        date=today.isoformat(),
        resets_at="00:00 PT",
        providers=providers,
        daily_member_limit=settings.daily_member_answer_limit,
        users=users,
    )

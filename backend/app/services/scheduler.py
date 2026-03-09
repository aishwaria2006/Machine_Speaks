import asyncio
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.device import Device
from app.models.telemetry import Telemetry
from app.models.insight import Insight
from app.services.ai import generate_auto_insight


scheduler = AsyncIOScheduler()


async def generate_for_all_devices() -> None:
    db: Session = SessionLocal()
    try:
        devices = db.query(Device).all()
        for device in devices:
            latest = (
                db.query(Telemetry)
                .filter(Telemetry.device_id == device.id)
                .order_by(Telemetry.ts.desc())
                .first()
            )
            if not latest:
                continue

            telemetry_dict = {
                "cpu_util": latest.cpu_util,
                "gpu_util": latest.gpu_util,
                "memory_util": latest.memory_util,
                "cpu_temp": latest.cpu_temp,
                "gpu_temp": latest.gpu_temp,
                "vibration": latest.vibration,
                "power_watts": latest.power_watts,
            }
            insights = await generate_auto_insight(device.name, telemetry_dict)
            for item in insights:
                db.add(
                    Insight(
                        device_id=device.id,
                        severity=item.get("severity", "info"),
                        title=item.get("title", "Insight"),
                        explanation=item.get("explanation", ""),
                        recommendation=item.get("recommendation", ""),
                    )
                )
        db.commit()
    finally:
        db.close()


def start_scheduler() -> None:
    if scheduler.running:
        return

    scheduler.add_job(lambda: asyncio.create_task(generate_for_all_devices()), "interval", seconds=30, id="auto_insights")
    scheduler.start()


def stop_scheduler() -> None:
    if scheduler.running:
        scheduler.shutdown(wait=False)

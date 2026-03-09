from fastapi import APIRouter
from fastapi.responses import PlainTextResponse

from app.services.agent_template import (
    AGENT_TEMPLATE,
    WINDOWS_INSTALL_SCRIPT,
    LINUX_INSTALL_SCRIPT,
    MACOS_INSTALL_SCRIPT,
)


router = APIRouter(prefix="/agent", tags=["agent"])


@router.get("/download")
def download_agent():
    return PlainTextResponse(
        AGENT_TEMPLATE,
        media_type="text/x-python",
        headers={"Content-Disposition": "attachment; filename=guardian-agent.py"},
    )


@router.get("/config-template")
def agent_config_template():
    return {
        "server_url": "https://your-jetson-host:8000",
        "api_key": "replace_with_agent_api_key",
        "device_external_id": "optional-device-id",
        "interval_seconds": 2,
        "request_timeout": 10,
        "verify_tls": True,
        "ca_cert_path": "",
        "queue_db_path": "guardian-agent-queue.db",
        "max_queue_items": 10000,
    }


@router.get("/install/windows")
def windows_install_script():
    return PlainTextResponse(
        WINDOWS_INSTALL_SCRIPT,
        media_type="text/plain",
        headers={"Content-Disposition": "attachment; filename=install-agent.ps1"},
    )


@router.get("/install/linux")
def linux_install_script():
    return PlainTextResponse(
        LINUX_INSTALL_SCRIPT,
        media_type="text/plain",
        headers={"Content-Disposition": "attachment; filename=install-agent.sh"},
    )


@router.get("/install/macos")
def macos_install_script():
    return PlainTextResponse(
        MACOS_INSTALL_SCRIPT,
        media_type="text/plain",
        headers={"Content-Disposition": "attachment; filename=install-agent-macos.sh"},
    )

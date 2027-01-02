from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError
from sqlalchemy.exc import TimeoutError as SATimeoutError

SERVICE_UNAVAILABLE_DETAIL = "The service is unavailable; try again shortly"


class ServiceUnavailableError(Exception):
    """Raised when an upstream dependency (e.g. JWKS or DB) cannot be reached."""


def _service_unavailable_response(_request: Request, _exc: Exception) -> JSONResponse:
    return JSONResponse(status_code=503, content={"detail": SERVICE_UNAVAILABLE_DETAIL})


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ServiceUnavailableError, _service_unavailable_response)
    app.add_exception_handler(OperationalError, _service_unavailable_response)
    app.add_exception_handler(SATimeoutError, _service_unavailable_response)

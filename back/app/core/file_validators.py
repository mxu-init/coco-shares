from typing import BinaryIO

from app.core.config import BYTES_PER_MEGABYTE, settings
from app.core.exceptions import FileTooLargeError, InvalidDataError

PDF_SIGNATURE = b"%PDF"
NOT_PDF_MESSAGE = "El archivo debe ser un PDF"


def read_pdf(stream: BinaryIO) -> bytes:
    content = stream.read(settings.MAX_FILE_SIZE_BYTES + 1)
    if len(content) > settings.MAX_FILE_SIZE_BYTES:
        raise FileTooLargeError(file_too_large_message())
    if not content.startswith(PDF_SIGNATURE):
        raise InvalidDataError(NOT_PDF_MESSAGE)
    return content


def file_too_large_message() -> str:
    max_size_in_megabytes = settings.MAX_FILE_SIZE_BYTES // BYTES_PER_MEGABYTE
    return f"El archivo supera el tamaño máximo permitido de {max_size_in_megabytes} MB"

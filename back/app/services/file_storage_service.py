from pathlib import Path
from typing import BinaryIO
from uuid import uuid4

from app.core.config import BYTES_PER_MEGABYTE, settings
from app.core.exceptions import InvalidDataError, PayloadTooLargeError

PDF_SIGNATURE = b"%PDF"
PDF_EXTENSION = ".pdf"
CHUNK_SIZE_BYTES = BYTES_PER_MEGABYTE
INVALID_PDF_MESSAGE = "El archivo debe ser un PDF"


def build_meeting_folder(meeting_id: int) -> str:
    return f"meetings/{meeting_id}"


def save_pdf(file: BinaryIO, folder: str) -> str:
    ensure_pdf_signature(file)
    relative_path = Path(folder) / f"{uuid4().hex}{PDF_EXTENSION}"
    absolute_path = resolve_upload_path(relative_path.as_posix())
    absolute_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        write_within_size_limit(file, absolute_path)
    except Exception:
        absolute_path.unlink(missing_ok=True)
        raise
    return relative_path.as_posix()


def copy_pdf(source: Path, folder: str) -> str:
    with source.open("rb") as file:
        return save_pdf(file, folder)


def delete_file(relative_path: str) -> None:
    resolve_upload_path(relative_path).unlink(missing_ok=True)


def delete_folder_if_empty(relative_path: str) -> None:
    folder = resolve_upload_path(relative_path)
    if folder.is_dir() and not any(folder.iterdir()):
        folder.rmdir()


def resolve_upload_path(relative_path: str) -> Path:
    return Path(settings.UPLOAD_DIR) / relative_path


def ensure_pdf_signature(file: BinaryIO) -> None:
    signature = file.read(len(PDF_SIGNATURE))
    file.seek(0)
    if signature != PDF_SIGNATURE:
        raise InvalidDataError(INVALID_PDF_MESSAGE)


def write_within_size_limit(file: BinaryIO, destination: Path) -> None:
    written_bytes = 0
    with destination.open("wb") as output:
        while chunk := file.read(CHUNK_SIZE_BYTES):
            written_bytes += len(chunk)
            if written_bytes > settings.MAX_FILE_SIZE_BYTES:
                raise PayloadTooLargeError(build_file_too_large_message())
            output.write(chunk)


def build_file_too_large_message() -> str:
    max_size_megabytes = settings.MAX_FILE_SIZE_BYTES // BYTES_PER_MEGABYTE
    return f"El archivo supera el tamaño máximo de {max_size_megabytes} MB"

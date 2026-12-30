"""Read citation metadata from uploaded PDF, DOCX, and XLSX files.

Files arrive as base64 text from the desktop window. Only three formats are
accepted, and each file's contents are checked against its format's signature,
so a renamed file is rejected instead of guessed at.
"""

from __future__ import annotations

import base64
import binascii
import io
from datetime import datetime
from pathlib import PurePath

from phycit.errors import ExtractionError, UnsupportedInputError
from phycit.models import Source, SourceKind
from phycit.names import parse_author

MAX_BYTES = 25 * 1024 * 1024

_FORMATS = {
    ".pdf": ("PDF file", b"%PDF-"),
    ".docx": ("Word document", b"PK\x03\x04"),
    ".xlsx": ("Excel spreadsheet", b"PK\x03\x04"),
}


def read_document(filename: str, data_base64: str) -> Source:
    """Read an uploaded file that arrives as base64 text."""
    # Base64 text is about 4/3 the size of the file; reject before decoding.
    if len(data_base64) * 3 // 4 > MAX_BYTES:
        raise UnsupportedInputError("That file is larger than 25 MB.")
    try:
        data = base64.b64decode(data_base64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ExtractionError("The file could not be read.") from exc
    return read_document_bytes(filename, data)


def read_document_bytes(filename: str, data: bytes) -> Source:
    """Read a PDF, DOCX or XLSX from its raw bytes (uploads and web links)."""
    suffix = PurePath(filename).suffix.lower()
    if suffix not in _FORMATS:
        raise UnsupportedInputError("Only PDF, DOCX and XLSX files can be cited.")
    if len(data) > MAX_BYTES:
        raise UnsupportedInputError("That file is larger than 25 MB.")

    label, signature = _FORMATS[suffix]
    if not data.startswith(signature):
        raise UnsupportedInputError(f"This file is not a valid {label}.")

    stem = PurePath(filename).stem
    if suffix == ".pdf":
        meta = _pdf_properties(data)
    elif suffix == ".docx":
        meta = _docx_properties(data)
    else:
        meta = _xlsx_properties(data)

    return _to_source(meta, stem, label)


def _pdf_properties(data: bytes) -> dict:
    from pypdf import PdfReader

    try:
        reader = PdfReader(io.BytesIO(data))
        if reader.is_encrypted:
            try:
                reader.decrypt("")
                reader.pages[0]
            except Exception as exc:
                raise ExtractionError("This PDF is password-protected.") from exc
        info = reader.metadata
        created = info.creation_date if info else None
        return {
            "title": info.title if info else None,
            "author": info.author if info else None,
            "created": created,
        }
    except ExtractionError:
        raise
    except Exception as exc:
        raise ExtractionError("This PDF could not be read.") from exc


def _docx_properties(data: bytes) -> dict:
    from docx import Document

    try:
        props = Document(io.BytesIO(data)).core_properties
        return {"title": props.title, "author": props.author, "created": props.created}
    except Exception as exc:
        raise ExtractionError("This Word document could not be read.") from exc


def _xlsx_properties(data: bytes) -> dict:
    from openpyxl import load_workbook

    try:
        workbook = load_workbook(io.BytesIO(data))
        props = workbook.properties
        result = {
            "title": props.title,
            "author": props.creator,
            "created": props.created,
        }
        workbook.close()
        return result
    except Exception as exc:
        raise ExtractionError("This spreadsheet could not be read.") from exc


# Titles that programs write by default. They say nothing about the document.
_GENERIC_TITLES = {
    "word document",
    "untitled",
    "document1",
    "book1",
    "sheet1",
    "presentation1",
}


def _to_source(meta: dict, stem: str, label: str) -> Source:
    warnings: list[str] = []

    title = (meta.get("title") or "").strip()
    if not title or title.lower() in _GENERIC_TITLES:
        title = stem
        warnings.append(
            "No useful title in the file properties; the file name is used."
        )

    # Email addresses are often stored as the author; they are not names.
    raw_author = (meta.get("author") or "").strip()
    names = [
        n.strip()
        for n in raw_author.replace(" and ", ";").split(";")
        if n.strip() and "@" not in n
    ]
    authors = tuple(parse_author(n) for n in names)
    if not authors:
        warnings.append("No author in the file properties.")

    created = meta.get("created")
    year = created.year if isinstance(created, datetime) else None
    if year is None:
        warnings.append("No date in the file properties; (n.d.) is used.")

    return Source(
        title=title,
        kind=SourceKind.DOCUMENT,
        authors=authors,
        year=year,
        descriptor=label,
        warnings=tuple(warnings),
    )

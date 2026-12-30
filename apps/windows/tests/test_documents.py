import base64
import io
from datetime import datetime

import pytest
from docx import Document
from openpyxl import Workbook
from pypdf import PdfWriter

from phycit.errors import ExtractionError, UnsupportedInputError
from phycit.extractors import documents
from phycit.formatters.apa import format_apa
from phycit.formatters.mla import format_mla
from phycit.models import Person, Source, SourceKind


def b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def make_pdf(title=None, author=None, created=None) -> bytes:
    writer = PdfWriter()
    writer.add_blank_page(width=72, height=72)
    info = {}
    if title:
        info["/Title"] = title
    if author:
        info["/Author"] = author
    if created:
        info["/CreationDate"] = created
    if info:
        writer.add_metadata(info)
    buf = io.BytesIO()
    writer.write(buf)
    return buf.getvalue()


def make_docx(title=None, author=None) -> bytes:
    doc = Document()
    if title:
        doc.core_properties.title = title
    if author:
        doc.core_properties.author = author
    doc.core_properties.created = datetime(2022, 3, 4)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def make_xlsx(title=None, creator=None) -> bytes:
    wb = Workbook()
    if title:
        wb.properties.title = title
    if creator:
        wb.properties.creator = creator
    wb.properties.created = datetime(2021, 1, 1)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def test_pdf_metadata_is_read():
    data = make_pdf("Quarterly Report", "Ana Cruz", "D:20230501000000")
    source = documents.read_document("report.pdf", b64(data))

    assert source.kind is SourceKind.DOCUMENT
    assert source.title == "Quarterly Report"
    assert source.authors == (Person(given="Ana", family="Cruz"),)
    assert source.year == 2023
    assert source.descriptor == "PDF file"
    assert source.warnings == ()


def test_docx_metadata_is_read():
    source = documents.read_document(
        "notes.docx", b64(make_docx("Field Notes", "Ben Lim"))
    )
    assert source.title == "Field Notes"
    assert source.authors[0].family == "Lim"
    assert source.year == 2022
    assert source.descriptor == "Word document"


def test_xlsx_metadata_is_read():
    source = documents.read_document(
        "budget.xlsx", b64(make_xlsx("Budget 2021", "Dana Ruiz"))
    )
    assert source.title == "Budget 2021"
    assert source.authors[0].family == "Ruiz"
    assert source.year == 2021
    assert source.descriptor == "Excel spreadsheet"


def test_missing_metadata_falls_back_to_file_name_with_warnings():
    source = documents.read_document("annual_plan.pdf", b64(make_pdf()))

    assert source.title == "annual_plan"
    assert any("file name" in w for w in source.warnings)
    assert any("author" in w for w in source.warnings)
    assert any("date" in w for w in source.warnings)


def test_multiple_authors_are_split():
    data = make_pdf("Joint Study", "Ana Cruz; Ben Lim")
    source = documents.read_document("study.pdf", b64(data))
    assert [p.family for p in source.authors] == ["Cruz", "Lim"]


@pytest.mark.parametrize("name", ["notes.txt", "refs.bib", "slides.pptx"])
def test_unsupported_formats_are_rejected(name):
    with pytest.raises(UnsupportedInputError):
        documents.read_document(name, b64(b"anything"))


def test_renamed_file_is_rejected_by_signature():
    with pytest.raises(UnsupportedInputError):
        documents.read_document("fake.pdf", b64(b"this is plain text"))


def test_corrupt_pdf_gives_clean_error():
    with pytest.raises(ExtractionError):
        documents.read_document("broken.pdf", b64(b"%PDF-1.4 truncated"))


def test_bad_base64_is_rejected():
    with pytest.raises(ExtractionError):
        documents.read_document("report.pdf", "!!!not base64!!!")


def test_oversized_file_is_rejected_before_decoding():
    too_big = "A" * (documents.MAX_BYTES * 4 // 3 + 16)
    with pytest.raises(UnsupportedInputError, match="25 MB"):
        documents.read_document("huge.pdf", too_big)


def test_document_apa_format_includes_descriptor():
    source = Source(
        title="Quarterly Report",
        kind=SourceKind.DOCUMENT,
        authors=(Person("Ana", "Cruz"),),
        year=2023,
        descriptor="PDF file",
    )
    assert format_apa(source) == "Cruz, A. (2023). Quarterly Report [PDF file]."


def test_document_mla_format_includes_descriptor():
    source = Source(
        title="Quarterly Report",
        kind=SourceKind.DOCUMENT,
        authors=(Person("Ana", "Cruz"),),
        year=2023,
        descriptor="PDF file",
    )
    assert format_mla(source).startswith("Cruz, Ana. Quarterly Report [PDF file].")


def test_generic_word_title_falls_back_to_file_name():
    source = documents.read_document(
        "ACT1_MECO_CRUZ.docx", b64(make_docx("Word Document", "Ana Cruz"))
    )
    assert source.title == "ACT1_MECO_CRUZ"
    assert any("file name" in w for w in source.warnings)


def test_email_author_is_not_used_as_a_name():
    source = documents.read_document(
        "film1.docx", b64(make_docx("Film Study", "someone@example.com"))
    )
    assert source.authors == ()
    assert any("author" in w for w in source.warnings)

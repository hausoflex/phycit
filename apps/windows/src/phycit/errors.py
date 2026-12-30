"""Project-specific exceptions. The UI shows these messages to the user."""

NOT_FOUND_MESSAGE = "No such content found."


class PhycitError(Exception):
    """Base class for errors that should be shown to the user, not traced."""


class ExtractionError(PhycitError):
    """A source could not be fetched or parsed."""


class ContentNotFoundError(ExtractionError):
    """The link or ISBN does not lead to citable content."""

    def __init__(self, message: str = NOT_FOUND_MESSAGE) -> None:
        super().__init__(message)


class UnsupportedInputError(PhycitError):
    """The input could not be identified or is not a supported type."""

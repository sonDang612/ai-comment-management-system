import re
import unicodedata

FORMAT_CHAR_CATEGORY = "Cf"
WHITESPACE_RUN = re.compile(
    r"[\t\n\v\f\r \u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+"
)


def normalize_model_input(text: str) -> str:
    normalized = unicodedata.normalize("NFKC", text)
    visible = "".join(
        char for char in normalized if unicodedata.category(char) != FORMAT_CHAR_CATEGORY
    )
    return WHITESPACE_RUN.sub(" ", visible).strip(" ")

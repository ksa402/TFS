"""Prepare a 3 or 4 page exam PDF for printing as a folded Arabic booklet.

Runs in the browser with Pyodide (features/exam-print.worker.js) on top of pypdf.
Pages are placed as vector Form XObjects, so text and drawings are never
rasterised, and extra copies reuse the same objects.

Booklet layout
--------------
One A3 landscape sheet, printed on both sides and folded in the middle with the
spine on the right. "Logical" pages 1-4 are the exam pages in reading order:

    front (outside):  [ 1 | 4 ]
    back  (inside):   [ 3 | 2 ]

That is how the back must look when the sheet is turned over sideways, i.e. when
the printer flips on the short edge. When it flips on the long edge, the back
side arrives upside down, so it is stored rotated by 180 degrees. All four output
modes therefore put exactly the same ink in the same places.

    sheets-short   A3 [1|4]            A3 [3|2]
    sheets-long    A3 [1|4]            A3 [3|2] turned 180 degrees
    pages-short    A4 1, 4, 3, 2       (printed 2 per sheet, left to right)
    pages-long     A4 1, 4, 2*, 3*     (* turned 180 degrees; turning the whole
                                        side also swaps its two halves)

A left-to-right (English) booklet has its spine on the left, so the two halves of
every side change places: front [ 4 | 1 ], back [ 2 | 3 ].
"""

from __future__ import annotations

import base64
import json
from io import BytesIO

from pypdf import PdfReader, PdfWriter
from pypdf.generic import (
    ArrayObject,
    BooleanObject,
    DecodedStreamObject,
    DictionaryObject,
    FloatObject,
    NameObject,
    NumberObject,
    StreamObject,
)

MM = 72 / 25.4
A4 = (210 * MM, 297 * MM)
A3_LANDSCAPE = (420 * MM, 297 * MM)

# (logical page, turned 180 degrees) for every slot, per output page.
LAYOUTS = {
    # The four decorated pages in reading order, for the on-screen preview.
    "logical": (((1, False),), ((2, False),), ((3, False),), ((4, False),)),
    "pages-short": (((1, False),), ((4, False),), ((3, False),), ((2, False),)),
    "pages-long": (((1, False),), ((4, False),), ((2, True),), ((3, True),)),
    "sheets-short": (((1, False), (4, False)), ((3, False), (2, False))),
    "sheets-long": (((1, False), (4, False)), ((2, True), (3, True))),
}

NUMBER_SIDE_MARGIN = 10 * MM
NUMBER_EDGE_MARGIN = 6 * MM
MAX_COPIES = 500

# Annotation flags (PDF 32000-1, table 165).
HIDDEN, PRINT, NO_VIEW = 2, 4, 32


def layout_for(mode: str, direction: str = "rtl"):
    """LAYOUTS[mode], mirrored for a booklet that opens from the left."""
    layout = LAYOUTS[mode]
    if direction != "ltr" or mode == "logical":
        return layout
    if mode.startswith("sheets"):
        return tuple(side[::-1] for side in layout)
    return tuple(layout[index ^ 1] for index in range(len(layout)))  # swap each pair of pages


class ExamError(Exception):
    """A problem the page explains to the user; `code` selects the message."""

    def __init__(self, code: str, pages: int = 0):
        super().__init__(code)
        self.code = code
        self.pages = pages


def open_pdf(data: bytes) -> PdfReader:
    try:
        reader = PdfReader(BytesIO(data))
        if reader.is_encrypted and not reader.decrypt(""):
            raise ExamError("password")
        count = len(reader.pages)
    except ExamError:
        raise
    except Exception as error:  # pypdf raises many different exception types
        raise ExamError("unreadable") from error
    if count not in (3, 4):
        raise ExamError("pages", count)
    return reader


def describe(data: bytes) -> dict:
    """Page count, and whether any page is not A4 portrait (it gets fitted onto A4)."""
    reader = open_pdf(data)
    sizes = [upright(page)[1:] for page in reader.pages]
    resized = any(abs(w - A4[0]) > 6 or abs(h - A4[1]) > 6 for w, h in sizes)
    return {"pages": len(sizes), "resized": resized}


# ------------------------------------------------------------------ geometry --


def multiply(first, second):
    """The PDF matrix that applies `first`, then `second`."""
    a, b, c, d, e, f = first
    g, h, i, j, k, l = second
    return (a * g + b * i, a * h + b * j, c * g + d * i, c * h + d * j, e * g + f * i + k, e * h + f * j + l)


def visible_box(page) -> tuple[float, float, float, float]:
    """The part of a source page that is shown and printed (crop box inside media box)."""
    media = [float(v) for v in page.mediabox]
    crop = [float(v) for v in page.cropbox]
    x0 = max(min(media[0], media[2]), min(crop[0], crop[2]))
    y0 = max(min(media[1], media[3]), min(crop[1], crop[3]))
    x1 = min(max(media[0], media[2]), max(crop[0], crop[2]))
    y1 = min(max(media[1], media[3]), max(crop[1], crop[3]))
    if x1 - x0 < 1 or y1 - y0 < 1:
        raise ExamError("unreadable")
    return x0, y0, x1, y1


def upright(page):
    """(matrix, width, height) that shows a source page the right way up at the origin."""
    x0, y0, x1, y1 = visible_box(page)
    w, h = x1 - x0, y1 - y0
    turn = int(page.get("/Rotate", 0) or 0) % 360
    if turn == 90:
        return (0, -1, 1, 0, -y0, w + x0), h, w
    if turn == 180:
        return (-1, 0, 0, -1, w + x0, h + y0), w, h
    if turn == 270:
        return (0, 1, -1, 0, h + y0, -x0), h, w
    return (1, 0, 0, 1, -x0, -y0), w, h


def frame_width(scale: float | None) -> float:
    """Thickness of the black frame: the share of the width the content gives up."""
    return A4[0] * (100 - scale) / 200 if scale else 0.0


# ------------------------------------------------------------------- objects --


def fmt(*values: float) -> str:
    return " ".join(f"{value:.5f}".rstrip("0").rstrip(".") for value in values)


def numbers(values) -> ArrayObject:
    return ArrayObject(FloatObject(round(float(value), 5)) for value in values)


def name_dict(entries: dict) -> DictionaryObject:
    return DictionaryObject({NameObject(key): value for key, value in entries.items()})


def add_stream(writer: PdfWriter, data: bytes, entries: dict):
    stream = DecodedStreamObject()
    stream.set_data(data)
    stream = stream.flate_encode()
    stream.update(name_dict(entries))
    return writer._add_object(stream)


def add_form(writer: PdfWriter, data: bytes, box, resources, extra: dict | None = None):
    entries = {
        "/Type": NameObject("/XObject"),
        "/Subtype": NameObject("/Form"),
        "/BBox": numbers(box),
        "/Resources": resources,
    }
    entries.update(extra or {})
    return add_stream(writer, data, entries)


def page_content(page) -> bytes:
    contents = page.get("/Contents")
    if contents is None:
        return b""
    contents = contents.get_object()
    parts = contents if isinstance(contents, ArrayObject) else [contents]
    return b"\n".join(part.get_object().get_data() for part in parts)


def printable_annotations(writer: PdfWriter, page):
    """(drawing commands, XObjects) for the notes, stamps and form fields that would print."""
    commands: list[str] = []
    objects: dict = {}
    annotations = page.get("/Annots")
    for item in annotations.get_object() if annotations is not None else []:
        try:
            annotation = item.get_object()
            flags = int(annotation.get("/F", 0))
            if flags & (HIDDEN | NO_VIEW) or not flags & PRINT or annotation.get("/Subtype") == "/Popup":
                continue
            appearance = annotation["/AP"].get_object()["/N"].get_object()
            if not isinstance(appearance, StreamObject):
                appearance = appearance[annotation.get("/AS", "/Off")].get_object()
            if not isinstance(appearance, StreamObject):
                continue
            rect = [float(v) for v in annotation["/Rect"]]
            box = [float(v) for v in appearance["/BBox"]]
            matrix = [float(v) for v in appearance.get("/Matrix", [1, 0, 0, 1, 0, 0])]
            corners = [multiply((1, 0, 0, 1, x, y), matrix)[4:] for x in box[::2] for y in box[1::2]]
            xs, ys = [c[0] for c in corners], [c[1] for c in corners]
            if max(xs) == min(xs) or max(ys) == min(ys):
                continue
            sx = abs(rect[2] - rect[0]) / (max(xs) - min(xs))
            sy = abs(rect[3] - rect[1]) / (max(ys) - min(ys))
            move = (sx, 0, 0, sy, min(rect[::2]) - min(xs) * sx, min(rect[1::2]) - min(ys) * sy)
            form = appearance.clone(writer)
            form[NameObject("/Type")] = NameObject("/XObject")
            form[NameObject("/Subtype")] = NameObject("/Form")
            key = f"/ExamNote{len(objects)}"
            objects[key] = form.indirect_reference or writer._add_object(form)
            commands.append(f"q {fmt(*move)} cm {key} Do Q")
        except (KeyError, TypeError, ValueError, AttributeError):
            continue  # a broken annotation is skipped, as viewers do
    return "\n".join(commands).encode(), objects


def source_form(writer: PdfWriter, page):
    """The original page as one reusable Form XObject."""
    resources = page.get("/Resources")
    resources = resources.get_object().clone(writer) if resources is not None else DictionaryObject()
    data = b"q\n" + page_content(page) + b"\nQ\n"
    notes, objects = printable_annotations(writer, page)
    if objects:
        resources = DictionaryObject(resources)
        existing = resources.get("/XObject")
        merged = DictionaryObject(existing.get_object() if existing is not None else {})
        merged.update(name_dict(objects))
        resources[NameObject("/XObject")] = merged
        data += notes + b"\n"
    extra = {}
    group = page.get("/Group")
    if group is not None:  # keeps transparency blending as on the original page
        extra["/Group"] = group.get_object().clone(writer)
    return add_form(writer, data, visible_box(page), resources, extra)


def number_image(writer: PdfWriter, label: dict):
    """A black page number drawn by the browser, passed as its alpha channel."""
    width, height = int(label["pixelWidth"]), int(label["pixelHeight"])
    alpha = base64.b64decode(label["alpha"])
    if len(alpha) != width * height:
        raise ValueError("page number image has the wrong size")
    entries = {
        "/Type": NameObject("/XObject"),
        "/Subtype": NameObject("/Image"),
        "/Width": NumberObject(width),
        "/Height": NumberObject(height),
        "/ColorSpace": NameObject("/DeviceGray"),
        "/BitsPerComponent": NumberObject(8),
    }
    mask = add_stream(writer, alpha, entries)
    return add_stream(writer, bytes(width * height), {**entries, "/SMask": mask})


def logical_page(writer: PdfWriter, page, scale: float | None, label: dict | None, position: dict):
    """One A4 exam page with its frame and number, as a Form XObject. `page` may be None (blank)."""
    width, height = A4
    border = frame_width(scale)
    commands: list[str] = []
    objects: dict = {}

    if page is not None:
        matrix, w, h = upright(page)
        fit = min(width / w, height / h) * (scale / 100 if scale else 1)
        place = (fit, 0, 0, fit, (width - w * fit) / 2, (height - h * fit) / 2)
        objects["/Source"] = source_form(writer, page)
        commands.append(f"q {fmt(*multiply(matrix, place))} cm /Source Do Q")

    if border:
        commands.append(
            "q 0 g "
            f"{fmt(0, 0, width, border)} re {fmt(0, height - border, width, border)} re "
            f"{fmt(0, border, border, height - 2 * border)} re "
            f"{fmt(width - border, border, border, height - 2 * border)} re f Q"
        )

    if label:
        w, h = float(label["width"]), float(label["height"])
        side = max(NUMBER_SIDE_MARGIN, border + 3 * MM)
        edge = max(NUMBER_EDGE_MARGIN, border + 2 * MM)
        x = {"left": side, "center": (width - w) / 2, "right": width - side - w}[position.get("h", "center")]
        y = {"bottom": edge, "top": height - edge - h}[position.get("v", "bottom")]
        objects["/Number"] = number_image(writer, label)
        commands.append(f"q {fmt(w, 0, 0, h, x, y)} cm /Number Do Q")

    resources = DictionaryObject()
    if objects:
        resources[NameObject("/XObject")] = name_dict(objects)
    return add_form(writer, "\n".join(commands).encode(), (0, 0, width, height), resources)


# --------------------------------------------------------------------- build --


def build(data: bytes, options: dict) -> bytes:
    """The finished PDF for one output mode.

    options: mode, direction ("rtl" or "ltr"), copies, scale (percent or None), position {v, h},
    labels (four entries, each None or a page-number image).
    """
    mode = options.get("mode", "logical")
    layout = layout_for(mode, options.get("direction", "rtl"))
    copies = 1 if mode == "logical" else int(options.get("copies", 1))
    if not 1 <= copies <= MAX_COPIES:
        raise ValueError("copies out of range")
    scale = options.get("scale")
    scale = float(scale) if scale else None
    if scale is not None and not 90 <= scale < 100:
        raise ValueError("scale out of range")
    position = options.get("position") or {}
    labels = options.get("labels") or [None] * 4

    reader = open_pdf(data)
    sources = list(reader.pages) + [None] * (4 - len(reader.pages))
    writer = PdfWriter()
    cells = [logical_page(writer, page, scale, labels[i], position) for i, page in enumerate(sources)]

    width, height = A4
    size = A3_LANDSCAPE if mode.startswith("sheets") else A4
    sides = []
    for slots in layout:
        commands = []
        used = {}
        for column, (number, turned) in enumerate(slots):
            key = f"/Page{number}"
            used[key] = cells[number - 1]
            x = column * width
            matrix = (-1, 0, 0, -1, x + width, height) if turned else (1, 0, 0, 1, x, 0)
            commands.append(f"q {fmt(*matrix)} cm {key} Do Q")
        content = add_stream(writer, "\n".join(commands).encode(), {})
        sides.append((content, name_dict({"/XObject": name_dict(used)})))

    for _copy in range(copies):
        for content, resources in sides:
            output = writer.add_blank_page(*size)
            output[NameObject("/Resources")] = resources
            output[NameObject("/Contents")] = content

    if mode != "logical":
        # Print dialogs that read these (Chrome does) pre-select the right flip.
        flip = "/DuplexFlipLongEdge" if mode.endswith("long") else "/DuplexFlipShortEdge"
        writer._root_object[NameObject("/ViewerPreferences")] = name_dict(
            {
                "/Duplex": NameObject(flip),
                "/NumCopies": NumberObject(1),
                "/PickTrayByPDFSize": BooleanObject(mode.startswith("sheets")),
            }
        )

    result = BytesIO()
    writer.write(result)
    return result.getvalue()


# ------------------------------------------------------------ browser bridge --


def run(path: str, output: str, request: str) -> str:
    """Entry point for the worker. Returns JSON.

    Without a request: {pages, resized}. With one: {layout}, and the PDF in
    `output`. A refused file gives {error, pages}.
    """
    with open(path, "rb") as handle:
        data = handle.read()
    options = json.loads(request) if request else None
    try:
        if options is None:
            return json.dumps(describe(data))
        result = build(data, options)
    except ExamError as error:
        return json.dumps({"error": error.code, "pages": error.pages})
    with open(output, "wb") as handle:
        handle.write(result)
    return json.dumps({"layout": layout_for(options.get("mode", "logical"), options.get("direction", "rtl"))})

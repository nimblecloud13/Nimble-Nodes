"""Nimble Middle Pan: put one on a workflow and the middle mouse button pans the canvas over every node's own panel.
NimbleCloud13 | nimblecloud13@gmail.com | https://github.com/nimblecloud13"""
__version__ = "0.1.0"   # MAJOR.MINOR.PATCH (the nimble-versioning skill)


class NimbleMiddlePan:
    """Does nothing when the workflow runs: everything happens in the browser (web/js/nimble_middle_pan.js)."""
    CATEGORY = "Nimble"
    RETURN_TYPES = ()
    FUNCTION = "noop"
    DESCRIPTION = ("Place one anywhere on the workflow: the middle mouse button then pans the canvas over every node's own "
                   "panel (text boxes, previews, custom panels), as it does over empty canvas. Bypass or mute it to turn it off. "
                   "It is never sent with a run.")

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {}}

    def noop(self):
        return ()


NODE_CLASS_MAPPINGS = {"NimbleMiddlePan": NimbleMiddlePan}
NODE_DISPLAY_NAME_MAPPINGS = {"NimbleMiddlePan": "Nimble Middle Pan"}
WEB_DIRECTORY = "./web"
__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]

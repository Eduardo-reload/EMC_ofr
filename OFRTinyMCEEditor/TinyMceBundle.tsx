import "tinymce/tinymce";
import "tinymce/models/dom/model";
import "tinymce/themes/silver";
import "tinymce/icons/default";

import "tinymce/plugins/autoresize";
import "tinymce/plugins/save";
import "tinymce/plugins/table";

export function TinyPlugins(): string[] {
  return ["autoresize", "save", "table"];
}

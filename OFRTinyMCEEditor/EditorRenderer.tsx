import * as React from "react";
import { Editor } from "@tinymce/tinymce-react";

import "./TinyMceBundle";
import { TinyPlugins } from "./TinyMceBundle";

interface TinyMceSelectionApi {
  getBookmark?: (type?: number, normalized?: boolean) => unknown;
  moveToBookmark?: (bookmark: unknown) => void;
}

interface TinyMceOptionsApi {
  set?: (name: string, value: unknown) => void;
}

interface TinyMceThemeApi {
  resizeTo?: (width: number | null, height: number | null) => void;
}

interface TinyMceEditorApi {
  selection?: TinyMceSelectionApi;
  options?: TinyMceOptionsApi;
  theme?: TinyMceThemeApi;
  execCommand?: (command: string) => void;
}

export interface EditorRendererProps {
  content: string;
  onEditorChange: (content: string) => void;
  width: number;
  height: number;
  notifyOutputChanged: () => void;
  readOnly: boolean;
  isViewMode: boolean;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  borderStyle?: string;
}

const COLOR_MAP: string[] = [
  "000000",
  "Black",
  "FFFFFF",
  "White",
  "E60000",
  "Red",
  "1976D2",
  "Blue",
  "2E7D32",
  "Green",
  "F9A825",
  "Yellow",
  "FB8C00",
  "Orange",
  "8E24AA",
  "Purple",
  "6D4C41",
  "Brown",
  "546E7A",
  "Gray",
];

export function EditorRenderer(props: EditorRendererProps): React.ReactElement {
  const wrapperRef = React.useRef<HTMLDivElement | null>(null);
  const editorRef = React.useRef<TinyMceEditorApi | null>(null);

  const [observedHeight, setObservedHeight] = React.useState<number>(props.height);
  const [pendingBookmark, setPendingBookmark] = React.useState<unknown>(null);
  const [restoreSelectionRequested, setRestoreSelectionRequested] = React.useState<boolean>(false);

  React.useEffect(() => {
    if (!wrapperRef.current) return;

    const ro = new ResizeObserver((entries: ResizeObserverEntry[]) => {
      const entry = entries[0];
      if (!entry) return;
      const next = Math.max(0, Math.floor(entry.contentRect.height));
      if (next > 0) setObservedHeight(next);
    });

    ro.observe(wrapperRef.current);
    return () => ro.disconnect();
  }, []);

  React.useEffect(() => {
    setObservedHeight(props.height);
  }, [props.height]);

  React.useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    const bw = typeof props.borderWidth === "number" && props.borderWidth >= 0 ? props.borderWidth : 0;
    const hostHeight = Math.max(0, Math.floor(observedHeight || props.height));
    const available = Math.max(0, hostHeight - bw * 2);
    const targetHeight = Math.max(400, available);
    const targetMaxHeight = Math.max(0, targetHeight - 20);

    // Keep TinyMCE's internal constraints in sync with the host container.
    try {
      editor.options?.set?.("max_height", targetMaxHeight);
      editor.options?.set?.("min_height", 400);
      editor.options?.set?.("height", targetHeight);
    } catch {
      // ignore
    }

    // Force a resize so the editable area expands/contracts with the control.
    try {
      editor.theme?.resizeTo?.(null, targetHeight);
    } catch {
      // ignore
    }

    // Nudge autoresize plugin if present.
    try {
      editor.execCommand?.("mceAutoResize");
    } catch {
      // ignore
    }
  }, [observedHeight, props.height]);

  React.useEffect(() => {
    if (!restoreSelectionRequested) return;
    if (!pendingBookmark) return;
    if (props.readOnly) return;

    const editor = editorRef.current;
    if (!editor) return;

    requestAnimationFrame(() => {
      try {
        editor.selection?.moveToBookmark?.(pendingBookmark);
      } catch {
        // ignore
      } finally {
        setRestoreSelectionRequested(false);
      }
    });
  }, [restoreSelectionRequested, pendingBookmark, props.readOnly]);

  const contentStyleParts: string[] = [
    "body { font-family: Arial, Helvetica, sans-serif; font-size: 14px; }",
  ];
  if (props.isViewMode) {
    contentStyleParts.push("body { background-color: #f3f3f3; }");
  }

  const borderWidth = typeof props.borderWidth === "number" && props.borderWidth >= 0 ? props.borderWidth : 0;
  const borderRadius = typeof props.borderRadius === "number" && props.borderRadius >= 0 ? props.borderRadius : 0;
  const borderColor = (props.borderColor ?? "").trim() || "transparent";
  const borderStyle = (props.borderStyle ?? "").trim() || (borderWidth > 0 ? "solid" : "none");

  const availableHeight = Math.max(0, Math.floor((observedHeight || props.height) - borderWidth * 2));
  const maxHeight = Math.max(0, Math.floor(availableHeight - 20));

  const outerStyle: React.CSSProperties = {
    width: props.width > 0 ? `${props.width}px` : undefined,
    height: props.height > 0 ? `${props.height}px` : undefined,
    minWidth: 100,
    minHeight: 100,
    border: `${borderWidth}px ${borderStyle} ${borderColor}`,
    borderRadius: `${borderRadius}px`,
    boxSizing: "border-box",
    overflow: "hidden",
    background: "#fff",
    display: "flex",
    flexDirection: "column",
  };

  return (
    <div
      ref={wrapperRef}
      className={
        "pcfRoot-OFRTinyMCEEditor" +
        (props.readOnly ? " isDisabled" : "") +
        (props.isViewMode ? " isViewMode" : "")
      }
      style={outerStyle}
    >
      <Editor
        licenseKey="gpl"
        value={props.content}
        onInit={(_evt: unknown, editor: unknown) => {
          editorRef.current = editor as TinyMceEditorApi;
        }}
        onEditorChange={(newValue) => props.onEditorChange(newValue)}
        disabled={props.readOnly}
        init={{
          menubar: false,
          plugins: TinyPlugins(),
          toolbar:
            "undo redo | blocks | bold italic underline forecolor | alignleft aligncenter alignright alignjustify | outdent indent | table",
          skin: false,
          content_css: false,
          branding: false,
          promotion: false,
          forced_root_block: "p",
          toolbar_mode: "sliding",
          inline: false,
          height: Math.max(400, Math.floor(observedHeight || props.height)),
          max_height: maxHeight,
          min_height: 400,
          font_family_formats:
            "Arial=arial,helvetica,sans-serif;" +
            "Helvetica=helvetica,arial,sans-serif;" +
            "Courier New=courier new,courier,monospace;" +
            "Times New Roman=times new roman,times,serif;" +
            "Georgia=georgia,palatino,serif;" +
            "Verdana=verdana,geneva,sans-serif;" +
            "Segoe UI=segoe ui,sans-serif",
          content_style: contentStyleParts.join("\n"),
          color_map: COLOR_MAP,
          save_onsavecallback: () => {
            const editor = editorRef.current;
            try {
              const bookmark = editor?.selection?.getBookmark?.(2, true);
              setPendingBookmark(bookmark);
              props.notifyOutputChanged();
              setRestoreSelectionRequested(true);
            } catch {
              props.notifyOutputChanged();
            }
          },
        }}
      />
    </div>
  );
}

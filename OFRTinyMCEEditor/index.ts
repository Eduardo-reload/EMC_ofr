import { IInputs, IOutputs } from "./generated/ManifestTypes";
import * as React from "react";
import { EditorRenderer, EditorRendererProps } from "./EditorRenderer";

export class OFRTinyMCEEditor implements ComponentFramework.ReactControl<IInputs, IOutputs> {
  private _notifyOutputChanged!: () => void;

  private _outputContent = "";
  private _isDirty = false;

  private _lastReadOnly: boolean | undefined;

  public constructor() {
    // Empty
  }

  public init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void,
    state: ComponentFramework.Dictionary
  ): void {
    this._notifyOutputChanged = notifyOutputChanged;

    context.mode.trackContainerResize(true);

    this._outputContent = context.parameters.contentHtml?.raw ?? "";
    this._isDirty = false;
  }

  private collectContent = (content: string): void => {
    this._outputContent = content;
    this._isDirty = true;
    this._notifyOutputChanged();
  };

  public updateView(context: ComponentFramework.Context<IInputs>): React.ReactElement {
    const initialContent = context.parameters.contentHtml.raw ?? "";

    const displayModeRaw = context.parameters.displayMode?.raw;
    const displayModeText = displayModeRaw != null ? String(displayModeRaw).trim() : "";
    const normalized = displayModeText.toUpperCase();

    let desiredReadOnly = false;
    let isViewMode = false;

    // Accept both: plain strings and common formula outputs.
    // Also accept numeric string values some apps may pass (0=Edit, 1=View, 2=Disabled).
    if (normalized === "VIEW" || normalized === "DISPLAYMODE.VIEW" || normalized === "1") {
      desiredReadOnly = true;
      isViewMode = true;
    } else if (normalized === "DISABLED" || normalized === "DISPLAYMODE.DISABLED" || normalized === "2") {
      desiredReadOnly = true;
    } else if (
      normalized === "EDIT" ||
      normalized === "DISPLAYMODE.EDIT" ||
      normalized === "NEW" ||
      normalized === "CREATE" ||
      normalized === "0"
    ) {
      desiredReadOnly = false;
    } else {
      // Default behavior when no displayMode is provided.
      desiredReadOnly = context.mode.isControlDisabled;
    }

    // Production-safe: never allow input displayMode to force edit when the host disables the control.
    const readOnly = context.mode.isControlDisabled ? true : desiredReadOnly;

    if (this._lastReadOnly === undefined) {
      this._lastReadOnly = readOnly;
    } else if (this._lastReadOnly !== readOnly) {
      this._outputContent = initialContent;
      this._isDirty = false;
      this._lastReadOnly = readOnly;
    } else if (readOnly) {
      this._outputContent = initialContent;
      this._isDirty = false;
    } else {
      // Edit mode: do not overwrite local content with external changes
      // (even if initialContent changes) to avoid stomping user edits.
      if (!this._isDirty && this._outputContent === "") {
        // Defensive: if we somehow started empty, adopt initial content once.
        this._outputContent = initialContent;
      }
    }

    const allocatedWidth = context.mode.allocatedWidth;
    const allocatedHeight = context.mode.allocatedHeight;

    const widthFromContainer = typeof allocatedWidth === "number" && allocatedWidth > 0 ? allocatedWidth : 500;
    const heightFromContainer = typeof allocatedHeight === "number" && allocatedHeight > 0 ? allocatedHeight : 500;

    // If Data Input width/height are set, use them; else use container size.
    const inputWidth = context.parameters.width?.raw;
    const inputHeight = context.parameters.height?.raw;
    const width = typeof inputWidth === "number" && inputWidth > 0 ? inputWidth : widthFromContainer;
    const height = typeof inputHeight === "number" && inputHeight > 0 ? inputHeight : heightFromContainer;

    const borderColorRaw = context.parameters.borderColor?.raw;
    const borderStyleRaw = context.parameters.borderStyle?.raw;
    const borderWidthRaw = context.parameters.borderWidth?.raw;
    const borderRadiusRaw = context.parameters.borderRadius?.raw;

    const borderColor = borderColorRaw != null ? String(borderColorRaw).trim() : "";
    const borderStyle = borderStyleRaw != null ? String(borderStyleRaw).trim() : "";
    const borderWidth = typeof borderWidthRaw === "number" ? borderWidthRaw : undefined;
    const borderRadius = typeof borderRadiusRaw === "number" ? borderRadiusRaw : undefined;

    const props: EditorRendererProps = {
      content: this._outputContent,
      onEditorChange: this.collectContent,
      width,
      height,
      notifyOutputChanged: this._notifyOutputChanged,
      readOnly,
      isViewMode,
      borderColor,
      borderStyle,
      borderWidth,
      borderRadius,
    };

    return React.createElement(EditorRenderer, props);
  }

  public getOutputs(): IOutputs {
    return {
      contentHtml: this._outputContent,
    };
  }

  public destroy(): void {
    // No-op
  }
}

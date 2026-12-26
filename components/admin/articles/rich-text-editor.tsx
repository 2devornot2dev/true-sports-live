"use client";

import { useEffect, useState, type MutableRefObject } from "react";
import { Node, mergeAttributes } from "@tiptap/core";
import {
  useEditor,
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  Undo,
  Redo,
  ImagePlus,
  UploadCloud,
  Twitter,
  Instagram,
  Youtube,
  Trash2,
  GripVertical,
  X,
} from "lucide-react";
import {
  getYouTubeEmbedUrl,
  isValidEmbedUrl,
  type EmbedPlatform,
  type TiptapDoc,
} from "@/lib/true-articles";

function cloneDoc(doc: unknown): TiptapDoc {
  return JSON.parse(JSON.stringify(doc)) as TiptapDoc;
}

function fileToCompressedDataUrl(
  file: File,
  maxWidth = 1400,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Invalid file result"));
        return;
      }

      // Skip canvas re-encoding for GIFs/SVGs
      if (file.type === "image/gif" || file.type === "image/svg+xml") {
        resolve(reader.result);
        return;
      }

      const img = new window.Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const webp = canvas.toDataURL("image/webp", quality);
        resolve(
          webp.startsWith("data:image/webp")
            ? webp
            : canvas.toDataURL("image/jpeg", quality)
        );
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function shouldStopNodeViewEvent({ event }: { event: Event }) {
  const target = event.target as HTMLElement | null;
  if (!target) return false;
  if (target.closest("[data-drag-handle]")) return false;
  return Boolean(target.closest("input, textarea, button, label, select"));
}

function ArticleImageNodeView({
  node,
  updateAttributes,
  deleteNode,
  selected,
}: ReactNodeViewProps) {
  const [dragActive, setDragActive] = useState(false);

  const src = String(node.attrs.src ?? "");
  const alt = String(node.attrs.alt ?? "");
  const caption = String(node.attrs.caption ?? "");
  const credit = String(node.attrs.credit ?? "");

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) return;
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      updateAttributes({ src: dataUrl });
    } catch {
      // ignore failed read
    }
  }

  return (
    <NodeViewWrapper
      className={`my-4 rounded-lg border bg-zinc-950 p-3 not-prose ${
        selected ? "border-zinc-400" : "border-zinc-800"
      }`}
    >
      <div contentEditable={false} onKeyDown={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              data-drag-handle
              className="flex cursor-grab items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 active:cursor-grabbing"
            >
              <GripVertical className="h-3.5 w-3.5" />
              <span>Image block</span>
            </div>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                src
                  ? "bg-emerald-950/60 text-emerald-400"
                  : "bg-amber-950/60 text-amber-400"
              }`}
            >
              {src ? "Attached" : "No image yet"}
            </span>
          </div>
          <button
            type="button"
            onClick={deleteNode}
            title="Remove image block"
            className="rounded p-1 text-zinc-500 hover:bg-red-950/60 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          className={`relative mb-2 overflow-hidden rounded-md border-2 border-dashed transition-colors ${
            dragActive
              ? "border-zinc-400 bg-zinc-900"
              : "border-zinc-800 bg-zinc-900/50"
          }`}
        >
          {src ? (
            <>
              <img
                src={src}
                alt={alt || caption || "Inline image"}
                className="max-h-72 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => updateAttributes({ src: "" })}
                title="Replace image"
                className="absolute top-2 right-2 rounded-full bg-black/75 p-1.5 text-zinc-300 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-1.5 text-zinc-500">
              <UploadCloud className="h-5 w-5" />
              <span className="text-xs">
                Drag an image, click to browse, or paste URL below
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
            </label>
          )}
        </div>

        <div className="space-y-2">
          <input
            type="url"
            placeholder="https://... image URL (or upload above)"
            value={src.startsWith("data:") ? "" : src}
            onChange={(e) => updateAttributes({ src: e.target.value })}
            className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              placeholder="Caption (optional)"
              value={caption}
              onChange={(e) => updateAttributes({ caption: e.target.value })}
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Credit (e.g. Getty Images)"
              value={credit}
              onChange={(e) => updateAttributes({ credit: e.target.value })}
              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
            />
          </div>

          <input
            type="text"
            placeholder="Alt text (accessibility)"
            value={alt}
            onChange={(e) => updateAttributes({ alt: e.target.value })}
            className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
          />
        </div>
      </div>
    </NodeViewWrapper>
  );
}

const ArticleImageNode = Node.create({
  name: "articleImage",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: "" },
      alt: { default: "" },
      caption: { default: "" },
      credit: { default: "" },
    };
  },

  parseHTML() {
    return [
      { tag: 'figure[data-type="article-image"]' },
      {
        tag: "img[src]",
        getAttrs: (el) => {
          if (typeof el === "string") return false;
          return {
            src: el.getAttribute("src") ?? "",
            alt: el.getAttribute("alt") ?? "",
            caption: "",
            credit: "",
          };
        },
      },
    ];
  },

  renderHTML({
    HTMLAttributes,
  }: {
    HTMLAttributes: Record<string, unknown>;
  }) {
    return [
      "figure",
      mergeAttributes(HTMLAttributes, { "data-type": "article-image" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ArticleImageNodeView, {
      stopEvent: shouldStopNodeViewEvent,
    });
  },
});

const PLATFORM_META: Record<
  EmbedPlatform,
  { label: string; placeholder: string; icon: typeof Twitter }
> = {
  x: {
    label: "X / Twitter",
    placeholder: "https://x.com/user/status/...",
    icon: Twitter,
  },
  instagram: {
    label: "Instagram",
    placeholder: "https://www.instagram.com/p/...",
    icon: Instagram,
  },
  youtube: {
    label: "YouTube",
    placeholder: "https://www.youtube.com/watch?v=...",
    icon: Youtube,
  },
};

function SocialEmbedNodeView({
  node,
  updateAttributes,
  deleteNode,
  selected,
}: ReactNodeViewProps) {
  const platform = ((node.attrs.platform as EmbedPlatform) ||
    "x") as EmbedPlatform;
  const url = String(node.attrs.url ?? "");
  const meta = PLATFORM_META[platform];
  const Icon = meta.icon;
  const valid = !url.trim() || isValidEmbedUrl(platform, url);
  const youtubeEmbed =
    platform === "youtube" && url ? getYouTubeEmbedUrl(url) : null;

  return (
    <NodeViewWrapper
      className={`my-4 rounded-lg border bg-zinc-950 p-3 not-prose ${
        selected ? "border-zinc-400" : "border-zinc-800"
      }`}
    >
      <div contentEditable={false} onKeyDown={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between">
          <div
            data-drag-handle
            className="flex cursor-grab items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 active:cursor-grabbing"
          >
            <GripVertical className="h-3.5 w-3.5 text-zinc-600" />
            <Icon className="h-3.5 w-3.5" />
            <span>{meta.label} Embed</span>
          </div>
          <button
            type="button"
            onClick={deleteNode}
            title="Remove embed"
            className="rounded p-1 text-zinc-500 hover:bg-red-950/60 hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <input
          type="url"
          placeholder={meta.placeholder}
          value={url}
          onChange={(e) => updateAttributes({ url: e.target.value })}
          className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
        />

        {!valid && (
          <p className="mt-1.5 text-[11px] text-red-400">
            Enter a valid {meta.label} URL.
          </p>
        )}

        {youtubeEmbed && (
          <div className="mt-2 aspect-video overflow-hidden rounded-md border border-zinc-800">
            <iframe
              src={youtubeEmbed}
              title="YouTube preview"
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

const SocialEmbedNode = Node.create({
  name: "socialEmbed",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      platform: { default: "x" },
      url: { default: "" },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="social-embed"]' }];
  },

  renderHTML({
    HTMLAttributes,
  }: {
    HTMLAttributes: Record<string, unknown>;
  }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "social-embed" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SocialEmbedNodeView, {
      stopEvent: shouldStopNodeViewEvent,
    });
  },
});

export function RichTextEditor({
  value,
  onChange,
  getDocRef,
}: {
  value: TiptapDoc;
  onChange: (doc: TiptapDoc) => void;
  getDocRef?: MutableRefObject<(() => TiptapDoc) | null>;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({
        placeholder: "Write the article...",
      }),
      ArticleImageNode,
      SocialEmbedNode,
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          "prose prose-invert prose-sm max-w-none min-h-full px-4 py-3 focus:outline-none",
      },
      handlePaste(view, event) {
        const items = Array.from(event.clipboardData?.items ?? []);
        const imageItem = items.find((item) => item.type.startsWith("image/"));
        if (!imageItem) return false;

        const file = imageItem.getAsFile();
        if (!file) return false;

        event.preventDefault();
        void fileToCompressedDataUrl(file)
          .then((dataUrl) => {
            const nodeType = view.state.schema.nodes.articleImage;
            if (!nodeType) return;
            const imageNode = nodeType.create({
              src: dataUrl,
              alt: "",
              caption: "",
              credit: "",
            });
            const paragraph = view.state.schema.nodes.paragraph.create();
            const tr = view.state.tr.replaceSelectionWith(imageNode);
            tr.insert(tr.selection.to, paragraph);
            view.dispatch(tr);
          })
          .catch(() => {});
        return true;
      },
      handleDrop(view, event, _slice, moved) {
        if (moved) return false;
        const file = event.dataTransfer?.files?.[0];
        if (!file || !file.type.startsWith("image/")) return false;

        event.preventDefault();
        const coords = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        });
        const insertPos = coords?.pos ?? view.state.selection.to;

        void fileToCompressedDataUrl(file)
          .then((dataUrl) => {
            const nodeType = view.state.schema.nodes.articleImage;
            if (!nodeType) return;
            const imageNode = nodeType.create({
              src: dataUrl,
              alt: "",
              caption: "",
              credit: "",
            });
            const paragraph = view.state.schema.nodes.paragraph.create();
            const tr = view.state.tr.insert(insertPos, [imageNode, paragraph]);
            view.dispatch(tr);
          })
          .catch(() => {});
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      onChange(cloneDoc(editor.getJSON()));
    },
  });

  useEffect(() => {
    if (!getDocRef) return;
    getDocRef.current = editor ? () => cloneDoc(editor.getJSON()) : null;
    return () => {
      getDocRef.current = null;
    };
  }, [editor, getDocRef]);

  if (!editor) return null;

  const Btn = ({
    onClick,
    active,
    title,
    children,
  }: {
    onClick: () => void;
    active?: boolean;
    title: string;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded p-1.5 hover:bg-zinc-800 ${
        active ? "bg-zinc-800 text-white" : "text-zinc-400"
      }`}
    >
      {children}
    </button>
  );

  function insertImage() {
    if (!editor) return;
    const pos = editor.state.selection.to;
    editor
      .chain()
      .focus()
      .insertContentAt(pos, [
        {
          type: "articleImage",
          attrs: { src: "", alt: "", caption: "", credit: "" },
        },
        { type: "paragraph" },
      ])
      .run();
  }

  function insertEmbed(platform: EmbedPlatform) {
    if (!editor) return;
    const pos = editor.state.selection.to;
    editor
      .chain()
      .focus()
      .insertContentAt(pos, [
        {
          type: "socialEmbed",
          attrs: { platform, url: "" },
        },
        { type: "paragraph" },
      ])
      .run();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border border-zinc-800 bg-zinc-900">
      <div className="flex shrink-0 flex-wrap items-center gap-0.5 border-b border-zinc-800 px-2 py-1.5">
        <Btn
          title="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
          active={editor.isActive("bold")}
        >
          <Bold className="h-4 w-4" />
        </Btn>
        <Btn
          title="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          active={editor.isActive("italic")}
        >
          <Italic className="h-4 w-4" />
        </Btn>
        <Btn
          title="Heading 2"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          active={editor.isActive("heading", { level: 2 })}
        >
          <Heading2 className="h-4 w-4" />
        </Btn>
        <Btn
          title="Heading 3"
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 3 }).run()
          }
          active={editor.isActive("heading", { level: 3 })}
        >
          <Heading3 className="h-4 w-4" />
        </Btn>
        <Btn
          title="Bullet list"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          active={editor.isActive("bulletList")}
        >
          <List className="h-4 w-4" />
        </Btn>
        <Btn
          title="Ordered list"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          active={editor.isActive("orderedList")}
        >
          <ListOrdered className="h-4 w-4" />
        </Btn>
        <Btn
          title="Quote"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          active={editor.isActive("blockquote")}
        >
          <Quote className="h-4 w-4" />
        </Btn>
        <Btn
          title="Link"
          onClick={() => {
            const url = window.prompt("Link URL");
            if (url) editor.chain().focus().setLink({ href: url }).run();
          }}
          active={editor.isActive("link")}
        >
          <LinkIcon className="h-4 w-4" />
        </Btn>

        <div className="mx-1 h-4 w-px bg-zinc-800" />

        <Btn title="Undo" onClick={() => editor.chain().focus().undo().run()}>
          <Undo className="h-4 w-4" />
        </Btn>
        <Btn title="Redo" onClick={() => editor.chain().focus().redo().run()}>
          <Redo className="h-4 w-4" />
        </Btn>

        <div className="ml-auto flex flex-wrap items-center gap-1 pt-1 sm:pt-0">
          <button
            type="button"
            onClick={insertImage}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800/80 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-700 hover:text-white"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>Image</span>
          </button>
          <button
            type="button"
            onClick={() => insertEmbed("x")}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800/80 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-700 hover:text-white"
          >
            <Twitter className="h-3.5 w-3.5" />
            <span>X</span>
          </button>
          <button
            type="button"
            onClick={() => insertEmbed("instagram")}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800/80 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-700 hover:text-white"
          >
            <Instagram className="h-3.5 w-3.5" />
            <span>IG</span>
          </button>
          <button
            type="button"
            onClick={() => insertEmbed("youtube")}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-800/80 px-2 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:bg-zinc-700 hover:text-white"
          >
            <Youtube className="h-3.5 w-3.5" />
            <span>YouTube</span>
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <EditorContent editor={editor} className="h-full" />
      </div>
    </div>
  );
}
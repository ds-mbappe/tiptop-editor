import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Clipboard, CloudUpload, CodeXml, Copy, CornerDownLeft, EllipsisVertical, ExternalLink, File, GripVertical, Heading1, Heading2, Heading3, Image, Italic, Link, List, ListOrdered, ListTodo, Minus, PaintBucket, Plus, Quote, RotateCcw, SquareCode, Strikethrough, Subscript, Superscript, Table2, Trash, Type, Underline } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/**
 * The icons the editor's own menus use, imported one by one so bundlers keep only these. Any other lucide
 * name (a custom slash command's `icon`, say) is loaded on demand by `Icon`.
 */
export const builtInIcons: Partial<Record<string, LucideIcon>> = {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Clipboard,
  CloudUpload,
  CodeXml,
  Copy,
  CornerDownLeft,
  EllipsisVertical,
  ExternalLink,
  File,
  GripVertical,
  Heading1,
  Heading2,
  Heading3,
  Image,
  Italic,
  Link,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  PaintBucket,
  Plus,
  Quote,
  RotateCcw,
  SquareCode,
  Strikethrough,
  Subscript,
  Superscript,
  Table2,
  Trash,
  Type,
  Underline,
}

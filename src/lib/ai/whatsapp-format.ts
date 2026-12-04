/**
 * Models write Markdown; WhatsApp has its own markup (`*bold*`,
 * `_italic_`, `~strike~`). Convert the common Markdown forms so the
 * customer never sees stray `**` or `#`. Single `*x*` and `_x_` are
 * already valid WhatsApp markup and stay as they are.
 */
export function toWhatsAppFormat(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    .replace(/__(.+?)__/g, '_$1_')
    .replace(/~~(.+?)~~/g, '~$1~')
    .replace(/^#{1,6}[ \t]+(.+?)[ \t]*#*[ \t]*$/gm, '*$1*')
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1 ($2)')
}

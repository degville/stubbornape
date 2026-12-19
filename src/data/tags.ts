export const TAG_IDS = [
  'essay',
  'dispatch',
  'oped',
  'interview',
  'reply',
  'music',
  'small-web',
  'bbs',
  'terminal',
  'writing',
  'games',
  'linux',
  'hardware',
] as const;

export type TagId = (typeof TAG_IDS)[number];

export interface TagMeta {
  label: string;
  description: string;
  group: 'form' | 'subject';
}

export const TAG_META: Record<TagId, TagMeta> = {
  essay: {
    label: 'essay',
    description: 'Longer reflective pieces exploring an idea, tool, or craft in depth.',
    group: 'form',
  },
  dispatch: {
    label: 'dispatch',
    description: 'Short, focused field notes and dispatches from the desk.',
    group: 'form',
  },
  oped: {
    label: 'oped',
    description: 'Opinion, argument, and point-of-view commentary.',
    group: 'form',
  },
  interview: {
    label: 'interview',
    description: 'Conversations with makers, musicians, writers, and sysops.',
    group: 'form',
  },
  reply: {
    label: 'reply',
    description: 'Direct follow-ups and responses to earlier posts in the archive.',
    group: 'form',
  },
  music: {
    label: 'music',
    description: 'Synthesizers, granular audio, MIDI librarians, sound design, and listening.',
    group: 'subject',
  },
  'small-web': {
    label: 'small-web',
    description: 'Gopher, RSS, self-hosted bookmarks, and calmer corners of the internet.',
    group: 'subject',
  },
  bbs: {
    label: 'bbs',
    description: 'Bulletin boards, ANSI art, offline mail runs, and FidoNet-era culture.',
    group: 'subject',
  },
  terminal: {
    label: 'terminal',
    description: 'Command-line interfaces, TUIs, plain-text workflows, and console tools.',
    group: 'subject',
  },
  writing: {
    label: 'writing',
    description: 'Plain Markdown notebooks, book-length drafting environments, and linking ideas.',
    group: 'subject',
  },
  games: {
    label: 'games',
    description: 'Open-source engines, ASCII arcades, chess over SSH, and thoughtful play.',
    group: 'subject',
  },
  linux: {
    label: 'linux',
    description: 'Hackable Unix utilities, open-source tooling, and system tinkering.',
    group: 'subject',
  },
  hardware: {
    label: 'hardware',
    description: 'Physical synths, MIDI patches, cables, and dedicated studio gear.',
    group: 'subject',
  },
};

export function getPrimaryTag(tags: readonly string[] | undefined): string {
  return tags?.[0] ?? 'dispatch';
}

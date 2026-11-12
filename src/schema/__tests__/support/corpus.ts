// Test-only: real stored documents, exported read-only from a MultiMagic
// database and kept OUTSIDE the repo (private content). Set SCHEMA_CORPUS_DIR
// to a folder of JSON files shaped [{ id, html }]; the corpus tests skip when
// it is unset.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export interface CorpusDoc { id: string; html: string }

export const corpusDir = process.env.SCHEMA_CORPUS_DIR

export function corpus(): CorpusDoc[] {
  if (!corpusDir || !existsSync(corpusDir)) return []
  return readdirSync(corpusDir)
    .filter(f => f.endsWith('.json'))
    .flatMap(f => (JSON.parse(readFileSync(join(corpusDir, f), 'utf8')) as CorpusDoc[] | null) ?? [])
    .filter(d => typeof d.html === 'string')
}

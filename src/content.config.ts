import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { makeSchemas, type Ref } from './schemas/index';

const S = makeSchemas(reference as unknown as Ref);
const g = (dir: string, pattern: string) => glob({ base: `./src/content/${dir}`, pattern });

export const collections = {
  learn: defineCollection({ loader: g('learn', '*.mdx'), schema: S.learn }),
  segments: defineCollection({ loader: g('segments', '*.mdx'), schema: S.segment }),
  companies: defineCollection({ loader: g('companies', '*.yaml'), schema: S.company }),
  drugs: defineCollection({ loader: g('drugs', '*.yaml'), schema: S.drug }),
  diseases: defineCollection({ loader: g('diseases', '*.mdx'), schema: S.disease }),
  glossary: defineCollection({ loader: g('glossary', '*.yaml'), schema: S.glossary }),
  policy: defineCollection({ loader: g('policy', '*.yaml'), schema: S.policy }),
  conditions: defineCollection({ loader: g('conditions', '*.yaml'), schema: S.condition }),
  genes: defineCollection({ loader: g('genes', '*.yaml'), schema: S.gene }),
  'gene-topics': defineCollection({ loader: g('gene-topics', '*.mdx'), schema: S.geneTopic }),
};

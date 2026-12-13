import 'katex/dist/katex.min.css'
import { useRef, useState, type ComponentProps } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import type { PluggableList } from 'unified'
import type { Question } from '@/api/types'
import { cn } from '@/lib/utils'
import { LabEmbed } from './LabEmbed'
import { remarkDirectives, rehypeHeadingIds } from './plugins'
import { QuestionCheck } from './QuestionCheck'

const schema: typeof defaultSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'forge-lab', 'forge-check'],
  attributes: {
    ...defaultSchema.attributes,
    code: [['className', /^language-./, 'math-inline', 'math-display']],
    'forge-lab': ['slug'],
    'forge-check': ['slug'],
  },
}

const remark: PluggableList = [remarkGfm, remarkMath, remarkDirectives]
// Sanitiza primeiro. KaTeX e realce rodam depois, sobre texto já limpo, e não aceitam HTML do autor.
const rehype: PluggableList = [
  [rehypeSanitize, schema],
  [rehypeKatex, { trust: false, strict: false, throwOnError: false }],
  [rehypeHighlight, { detect: false }],
  rehypeHeadingIds,
]

function CodeBlock(props: ComponentProps<'pre'>) {
  const ref = useRef<HTMLPreElement>(null)
  const [status, setStatus] = useState('')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ref.current?.innerText ?? '')
      setStatus('Copiado')
    } catch {
      setStatus('Não foi possível copiar. Selecione o texto.')
    }
  }
  return (
    <div className="my-6">
      {/* Região rolável precisa de foco para ser percorrida pelo teclado. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre ref={ref} tabIndex={0} aria-label="Bloco de código" role="region" {...props} />
      <div className="mt-1 flex items-center justify-end gap-3 text-ui text-muted-foreground">
        <span role="status">{status}</span>
        <button type="button" className="link min-h-6" onClick={() => void copy()}>Copiar</button>
      </div>
    </div>
  )
}

function Anchor({ href, children, ...props }: ComponentProps<'a'>) {
  const external = /^https?:/i.test(href ?? '')
  return (
    <a href={href} {...props} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
      {external && <span className="sr-only"> (abre em nova aba)</span>}
    </a>
  )
}

const base: Components = {
  a: ({ node: _, ...props }) => <Anchor {...props} />,
  pre: ({ node: _, ...props }) => <CodeBlock {...props} />,
  table: ({ node: _, ...props }) => (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabela"><table {...props} /></div>
  ),
}
const inlineComponents: Components = { ...base, p: ({ node: _, ...props }) => <span {...props} /> }

interface MarkdownProps { children: string; questions?: Question[]; className?: string }

/** Markdown do currículo: sem HTML bruto, com matemática, código, laboratório e pergunta embutida. */
export function Markdown({ children, questions, className }: MarkdownProps) {
  const components = {
    ...base,
    'forge-lab': ({ slug }: { slug: string }) => <LabEmbed slug={slug} />,
    'forge-check': ({ slug }: { slug: string }) => <QuestionCheck key={slug} slug={slug} question={questions?.find((q) => q.slug === slug)} />,
  } as Components
  return (
    <div className={cn('md', className)}>
      <ReactMarkdown remarkPlugins={remark} rehypePlugins={rehype} components={components}>{children}</ReactMarkdown>
    </div>
  )
}

/** Texto curto de enunciado e alternativa, sem caixa própria. */
export const InlineMarkdown = ({ children }: { children: string }) => (
  <span className="md"><ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={rehype} components={inlineComponents}>{children}</ReactMarkdown></span>
)

import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createQueryClient } from '@/api/queryClient'
import type { LabDefinition } from '@/labs/registry'
import { lesson } from '@/test/fixtures'
import { Markdown } from './Markdown'
import { headings, parseDirective } from './plugins'

const registry = vi.hoisted(() => ({ lab: undefined as LabDefinition | undefined }))
vi.mock('@/labs/registry', () => ({ labs: {}, getLab: () => registry.lab }))
beforeEach(() => void (registry.lab = undefined))

const show = (text: string, questions = lesson().questions) =>
  render(<QueryClientProvider client={createQueryClient()}><Markdown questions={questions}>{text}</Markdown></QueryClientProvider>).container

it('descarta HTML bruto e endereço perigoso', () => {
  const html = show('<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">\n\n[a](javascript:alert(1)) <forge-lab slug="vetores"></forge-lab>\n\n![i](data:text/html,x)').innerHTML
  expect(html).not.toMatch(/<script|onerror|javascript:|data:text/)
  expect(html).not.toContain('Laboratório em preparação')
})

it('não deixa KaTeX criar link nem HTML', () => {
  const box = show('$\\href{javascript:alert(1)}{x}$ e $\\htmlClass{a}{y}$')
  expect(box.querySelector('a')).toBeNull()
  expect(box.innerHTML).not.toContain('href="javascript')
})

it('renderiza matemática, código realçado, tabela e link externo', () => {
  const box = show('$x^2$\n\n$$\ny = 1\n$$\n\n```python\ndef f(): pass\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n[fora](https://exemplo.org)')
  expect(box.querySelectorAll('.katex').length).toBe(2)
  expect(box.querySelector('.katex-display')).not.toBeNull()
  expect(box.querySelector('.hljs-keyword')).toHaveTextContent('def')
  expect(screen.getByRole('table')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /fora.*abre em nova aba/ })).toHaveAttribute('rel', 'noopener noreferrer')
})

it('troca diretivas isoladas e preserva as que estão em código', () => {
  const box = show('::lab{slug="vetores"}\n\n```text\n::lab{slug="vetores"}\n```\n\n::check{question="q-taxa"}\n\ntexto ::lab{slug="x"} no meio')
  expect(screen.getAllByText('Laboratório em preparação')).toHaveLength(1)
  expect(screen.getByRole('button', { name: 'Verificar resposta' })).toBeInTheDocument()
  expect(box.querySelector('pre')).toHaveTextContent('::lab{slug="vetores"}')
  expect(box).toHaveTextContent('texto ::lab{slug="x"} no meio')
})

it('valida a diretiva e avisa quando a pergunta não veio', () => {
  expect(parseDirective('::check{question="a-b"}')).toEqual({ kind: 'check', slug: 'a-b' })
  expect(['::lab{question="a"}', '::lab{slug="A b"}', '::lab{slug="a"} x', ':lab{slug="a"}'].map(parseDirective)).toEqual([null, null, null, null])
  show('::check{question="outra"}')
  expect(screen.getByText('Pergunta em preparação')).toBeInTheDocument()
})

it('gera no índice os mesmos ids do texto, sem títulos de blocos de código', () => {
  const body = lesson().body_markdown
  const toc = headings(body)
  expect(toc).toEqual([{ id: 'intuicao', text: 'Intuição' }, { id: 'uso-de-f-x', text: 'Uso de f(x)' }, { id: 'intuicao-2', text: 'Intuição' }])
  const box = show(body)
  expect([...box.querySelectorAll('h2')].map((h) => h.id)).toEqual(toc.map((h) => h.id))
})

it('carrega o laboratório registrado; se falhar, só a moldura mostra o erro', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  let broken = true
  const load = vi.fn(() => (broken ? Promise.reject(new Error('x')) : Promise.resolve({ default: () => <p>Laboratório aberto</p> })))
  registry.lab = { title: 'L', description: '', minHeight: 300, load }
  show('Antes\n\n::lab{slug="vetores"}')
  expect(await screen.findByText('O laboratório não abriu neste navegador')).toBeInTheDocument()
  expect(screen.getByText('Antes')).toBeInTheDocument()
  broken = false
  await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(await screen.findByText('Laboratório aberto')).toBeInTheDocument()
})

import type { ComponentType } from 'react'

/**
 * Contrato entre o app e os laboratórios (ARCHITECTURE.md, seção Frontend).
 * Esta pasta é do Interactive Lab Engineer. O app só lê `labs` e nunca mostra
 * laboratório que não esteja registrado aqui.
 */

/** CONTRACTS.md, seção 3. */
export type LabSlug =
  | 'vetores' | 'transformacao-matrizes' | 'distribuicoes-probabilidade' | 'teorema-bayes'
  | 'gradiente-descendente' | 'regressao-linear' | 'fronteira-decisao' | 'k-means' | 'rede-neural'
  | 'funcoes-ativacao' | 'retropropagacao' | 'convolucao' | 'tokenizacao' | 'similaridade-embeddings'
  | 'mapa-atencao' | 'arquitetura-transformer' | 'estrategias-amostragem' | 'pipeline-rag'
  | 'grafo-execucao-agente' | 'escalonador-multiagente' | 'metricas-fine-tuning' | 'latencia-inferencia'

export interface LabDefinition {
  title: string
  /** Uma frase, para listas. */
  description: string
  /** Altura reservada enquanto carrega, em px. */
  minHeight: number
  /** Importação sob demanda de `Lab.tsx`, que desenha a própria moldura (DESIGN_SYSTEM.md, seção 5). */
  load: () => Promise<{ default: ComponentType }>
}

export const labs: Partial<Record<LabSlug, LabDefinition>> = {
  vetores: {
    title: 'Vetores',
    description: 'Mova duas setas e veja a soma, a diferença e o produto escalar.',
    minHeight: 1170,
    load: () => import('./vetores/Lab'),
  },
  'transformacao-matrizes': {
    title: 'Transformação por matrizes',
    description: 'Estique, gire, espelhe e achate o plano mudando o destino dos dois eixos.',
    minHeight: 1250,
    load: () => import('./transformacao-matrizes/Lab'),
  },
  'gradiente-descendente': {
    title: 'Gradiente descendente',
    description: 'Leia a inclinação de uma curva e compare três taxas de aprendizado a partir do mesmo ponto.',
    minHeight: 1600,
    load: () => import('./gradiente-descendente/Lab'),
  },
  'teorema-bayes': {
    title: 'Teorema de Bayes',
    description: 'Ajuste a priori e a qualidade do teste e conte quantos positivos estão mesmo doentes.',
    minHeight: 1490,
    load: () => import('./teorema-bayes/Lab'),
  },
  'distribuicoes-probabilidade': {
    title: 'Distribuições de probabilidade',
    description: 'Compare a teoria de quatro distribuições com amostras simuladas de tamanhos diferentes.',
    minHeight: 1240,
    load: () => import('./distribuicoes-probabilidade/Lab'),
  },
}

export function getLab(slug: string): LabDefinition | undefined {
  return Object.hasOwn(labs, slug) ? labs[slug as LabSlug] : undefined
}

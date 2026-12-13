interface DataTableProps {
  /** Texto do botão que abre a tabela. */
  summary: string
  columns: readonly string[]
  rows: readonly (readonly string[])[]
}

/** Equivalente textual de um gráfico, recolhido por padrão. A primeira coluna nomeia a linha. */
export function DataTable({ summary, columns, rows }: DataTableProps) {
  return (
    <details className="mt-4">
      <summary className="min-h-6 w-fit cursor-pointer py-1 font-medium">{summary}</summary>
      {/* Região rolável precisa de foco para quem usa só o teclado. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div role="region" aria-label={summary} tabIndex={0} className="mt-2 max-h-72 overflow-auto">
        <table className="w-full text-right font-mono text-xs">
          <thead>
            <tr>{columns.map((name) => <th key={name} scope="col" className="sticky top-0 bg-background py-1.5 pr-3 text-right font-medium text-muted-foreground">{name}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]} className="border-t border-border">
                {row.map((cell, i) => (i === 0
                  ? <th key={columns[i]} scope="row" className="py-1.5 pr-3 text-right font-normal whitespace-nowrap">{cell}</th>
                  : <td key={columns[i]} className="py-1.5 pr-3 whitespace-nowrap">{cell}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

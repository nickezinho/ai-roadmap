import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { ApiError } from '@/api/client'
import { errorMessage, isCode } from '@/api/errors'
import { useLogin, useRegister } from '@/api/queries'
import { SESSION_EXPIRED } from '@/api/queryClient'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { usePageTitle } from '@/lib/hooks'

type Errors = Record<string, string | undefined>
const EMAIL = /^[^\s@]+@[^\s@]+$/

/** Erros por campo da tela e da API, com foco no primeiro inválido. */
function useFormErrors(names: string[]) {
  const [errors, setErrors] = useState<Errors>({})
  const show = (form: HTMLFormElement, next: Errors): boolean => {
    setErrors(next)
    const first = names.find((name) => next[name])
    if (first) (form.elements.namedItem(first) as HTMLInputElement | null)?.focus()
    return first !== undefined
  }
  /** Devolve true se algum campo da tela recebeu a mensagem. */
  const fromApi = (form: HTMLFormElement, error: unknown): boolean =>
    error instanceof ApiError && show(form, Object.fromEntries(names.map((name) => [name, error.field(name)])))
  return { errors, show, fromApi }
}

function PasswordField({ error, hint, autoComplete }: { error?: string; hint?: string; autoComplete: string }) {
  const [visible, setVisible] = useState(false)
  return (
    <Field
      label="Senha" name="password" type={visible ? 'text' : 'password'} autoComplete={autoComplete} error={error} hint={hint}
      action={<button type="button" className="link min-h-6 text-ui text-muted-foreground" aria-pressed={visible} onClick={() => setVisible(!visible)}>Mostrar senha</button>}
    />
  )
}

function Shell({ title, children }: { title: string; children: ReactNode }) {
  usePageTitle(title)
  return <div className="mx-auto w-full max-w-[22rem] pt-12 md:pt-24"><h1 className="mb-6 text-2xl font-semibold tracking-[-0.015em]">{title}</h1>{children}</div>
}

const read = (form: HTMLFormElement, name: string) => String(new FormData(form).get(name) ?? '')

export function Login() {
  const login = useLogin()
  const { state } = useLocation()
  const expired = useQueryClient().getQueryData(SESSION_EXPIRED) === true
  const { errors, show, fromApi } = useFormErrors(['email', 'password'])
  const [failure, setFailure] = useState<string>()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (login.isPending) return
    const form = event.currentTarget
    const input = { email: read(form, 'email').trim(), password: read(form, 'password') }
    setFailure(undefined)
    if (show(form, { email: input.email ? undefined : 'Informe seu e-mail.', password: input.password ? undefined : 'Informe sua senha.' })) return
    login.mutate(input, {
      onError: (error) => {
        if (!fromApi(form, error)) setFailure(isCode(error, 'unauthenticated') ? 'E-mail ou senha incorretos.' : errorMessage(error))
      },
    })
  }
  return (
    <Shell title="Entrar">
      {expired && <Alert tone="info" className="mb-6" title="Sua sessão terminou. Entre para continuar." />}
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field label="E-mail" name="email" type="email" autoComplete="email" error={errors.email} />
        <PasswordField error={errors.password} autoComplete="current-password" />
        {failure && <p role="alert" className="text-danger">{failure}</p>}
        <Button type="submit" variant="primary" busy={login.isPending}>{login.isPending ? 'Entrando' : 'Entrar'}</Button>
      </form>
      <p className="mt-6 text-muted-foreground">Ainda não tem conta? <Link to="/criar-conta" state={state} className="link text-foreground">Criar conta</Link></p>
    </Shell>
  )
}

export function Register() {
  const register = useRegister()
  const { state } = useLocation()
  const { errors, show, fromApi } = useFormErrors(['display_name', 'email', 'password'])
  const [failure, setFailure] = useState<string>()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (register.isPending) return
    const form = event.currentTarget
    const input = { display_name: read(form, 'display_name').trim(), email: read(form, 'email').trim(), password: read(form, 'password') }
    const length = [...input.password].length
    setFailure(undefined)
    const invalid = show(form, {
      display_name: input.display_name ? undefined : 'Informe como quer ser chamado.',
      email: EMAIL.test(input.email) ? undefined : 'Informe um e-mail válido, como nome@exemplo.com.',
      password: length < 10 ? 'A senha precisa de pelo menos 10 caracteres.' : length > 128 ? 'A senha pode ter no máximo 128 caracteres.' : undefined,
    })
    if (invalid) return
    register.mutate(input, {
      onError: (error) => {
        if (fromApi(form, error)) return
        if (isCode(error, 'conflict')) show(form, { email: 'Já existe uma conta com este e-mail. Entre ou use outro.' })
        else setFailure(errorMessage(error))
      },
    })
  }
  return (
    <Shell title="Criar conta">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <Field label="Nome" name="display_name" autoComplete="name" error={errors.display_name} />
        <Field label="E-mail" name="email" type="email" autoComplete="email" error={errors.email} />
        <PasswordField error={errors.password} hint="De 10 a 128 caracteres. Uma frase funciona bem." autoComplete="new-password" />
        {failure && <p role="alert" className="text-danger">{failure}</p>}
        <Button type="submit" variant="primary" busy={register.isPending}>{register.isPending ? 'Criando conta' : 'Criar conta'}</Button>
      </form>
      <p className="mt-6 text-muted-foreground">Já tem conta? <Link to="/entrar" state={state} className="link text-foreground">Entrar</Link></p>
    </Shell>
  )
}

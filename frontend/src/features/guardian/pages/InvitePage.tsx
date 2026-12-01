import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '@/shared/api/errors'
import { Button } from '@/shared/ui/button'
import { FloatingField } from '@/shared/ui/FloatingField'
import { PasswordStrength } from '@/shared/ui/PasswordStrength'
import { Surface } from '@/shared/ui/Surface'
import { useAcceptInvite } from '../hooks'
import { inviteSchema, type InviteValues } from '../schemas'

export function InvitePage() {
  const navigate = useNavigate()
  const accept = useAcceptInvite()
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, watch, formState } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { codigo: '', senha: '', confirmar: '' },
  })
  const errors = formState.errors

  async function onSubmit(values: InviteValues) {
    setError(null)
    try {
      await accept.mutateAsync({ codigo: values.codigo.trim(), senha: values.senha })
      navigate('/login?invite=ok', { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Surface className="flex w-full max-w-[400px] flex-col p-8">
        <h1 className="text-title font-bold text-ink">EducaMobile</h1>
        <p className="mb-6 text-caption text-ink-muted">Use o código que a escola enviou para criar seu acesso.</p>
        {error && (
          <p role="alert" className="mb-4 rounded-[14px] bg-[rgba(220,38,38,0.1)] px-3 py-2 text-body text-danger">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col">
          <FloatingField label="Código do convite" autoComplete="one-time-code" error={errors.codigo?.message} {...register('codigo')} />
          <FloatingField label="Crie uma senha" type="password" autoComplete="new-password" error={errors.senha?.message} {...register('senha')} />
          <PasswordStrength value={watch('senha')} />
          <FloatingField label="Repita a senha" type="password" autoComplete="new-password" error={errors.confirmar?.message} {...register('confirmar')} />
          <Button type="submit" className="mt-2" disabled={accept.isPending}>
            Criar acesso
          </Button>
        </form>
        <img src="/utfpr-logo.svg" alt="UTFPR" className="mt-8 h-10 w-auto self-center" />
      </Surface>
    </main>
  )
}

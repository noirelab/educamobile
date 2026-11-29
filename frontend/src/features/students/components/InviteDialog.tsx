import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Copy, UserPlus } from 'lucide-react'
import { errorMessage } from '@/shared/api/errors'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { FloatingField } from '@/shared/ui/FloatingField'
import { notifySuccess } from '@/shared/ui/toast'
import { useCreateInvite } from '../hooks'
import { inviteSchema, type InviteFormValues } from '../schemas'

export function InviteDialog({ studentId }: { studentId: number }) {
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const create = useCreateInvite()
  const { register, handleSubmit, reset, formState } = useForm<InviteFormValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { nome: '', email: '', parentesco: '', principal: false },
  })

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      setCode(null)
      setError(null)
      reset()
    }
  }

  async function onSubmit(values: InviteFormValues) {
    setError(null)
    try {
      const invite = await create.mutateAsync({ ...values, estudante_id: studentId })
      setCode(invite.codigo)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <UserPlus aria-hidden="true" />
          Convidar responsável
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Convidar responsável</DialogTitle>
          <DialogDescription>O responsável cria a conta com o código e depois aceita o termo.</DialogDescription>
        </DialogHeader>
        {code ? (
          <div className="flex flex-col gap-3">
            <p className="rounded-[14px] bg-accent-soft px-4 py-3 text-center font-mono text-[22px] font-bold tracking-wider text-accent">
              {code}
            </p>
            <p className="text-caption text-ink-muted">Envie este código ao responsável. Ele não aparece de novo.</p>
            <Button
              variant="secondary"
              onClick={() => {
                void navigator.clipboard?.writeText(code)
                notifySuccess('Código copiado')
              }}
            >
              <Copy aria-hidden="true" />
              Copiar código
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col">
            {error && (
              <p role="alert" className="mb-3 text-caption text-danger">
                {error}
              </p>
            )}
            <FloatingField label="Nome" error={formState.errors.nome?.message} {...register('nome')} />
            <FloatingField label="E-mail" type="email" error={formState.errors.email?.message} {...register('email')} />
            <FloatingField label="Parentesco" error={formState.errors.parentesco?.message} {...register('parentesco')} />
            <label className="mb-4 flex items-center gap-2 text-body text-ink">
              <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" {...register('principal')} />
              Responsável principal
            </label>
            <Button type="submit" disabled={create.isPending}>
              Gerar convite
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

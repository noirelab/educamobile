import { useState } from 'react'
import { errorMessage } from '@/shared/api/errors'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { useAcceptConsent } from '../hooks'

export function ConsentDialog({ childId, childName }: { childId: number; childName: string }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const accept = useAcceptConsent()

  async function handleAccept() {
    setError(null)
    try {
      await accept.mutateAsync(childId)
      setOpen(false)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-12 w-full">Aceitar termo</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Termo de consentimento</DialogTitle>
          <DialogDescription>{`Para acompanhar ${childName} pelo aplicativo.`}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 text-body text-ink">
          <p>A prefeitura usa os dados da criança só para o transporte escolar: nome, foto, escola, parada e os registros de embarque e desembarque.</p>
          <p>Você vê a posição do ônibus só durante a viagem da criança. As posições ficam guardadas por 90 dias.</p>
          <p>Você pode pedir a correção dos dados à secretaria a qualquer momento.</p>
        </div>
        {error && (
          <p role="alert" className="text-caption text-danger">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button disabled={accept.isPending} onClick={() => void handleAccept()}>
            Li e aceito
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

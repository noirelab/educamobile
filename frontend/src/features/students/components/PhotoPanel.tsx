import { useRef } from 'react'
import { ImageUp, Trash2, UserRound } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { Panel } from '@/shared/ui/Panel'
import { notifyError, notifySuccess } from '@/shared/ui/toast'
import { usePhotoMutations, usePhotoUrl } from '../hooks'

export function PhotoPanel({ studentId, hasPhoto, canEdit }: { studentId: number; hasPhoto: boolean; canEdit: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const photo = usePhotoUrl(studentId, hasPhoto)
  const { upload, remove } = usePhotoMutations(studentId)

  async function onFile(file: File | undefined) {
    if (!file) return
    try {
      await upload.mutateAsync(file)
      notifySuccess('Foto atualizada')
    } catch (e) {
      notifyError(e)
    }
  }

  return (
    <Panel title="Foto" caption="Usada pela equipe da viagem para reconhecer a criança">
      <div className="flex items-center gap-4">
        {hasPhoto && photo.data ? (
          <img src={photo.data.url} alt="Foto do estudante" className="h-24 w-24 rounded-[14px] object-cover" />
        ) : (
          <div className="flex h-24 w-24 items-center justify-center rounded-[14px] bg-surface-muted text-ink-muted">
            <UserRound size={32} strokeWidth={1.75} aria-hidden="true" />
          </div>
        )}
        {canEdit && (
          <div className="flex flex-col gap-2">
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              aria-label="Arquivo da foto"
              onChange={(event) => void onFile(event.target.files?.[0])}
            />
            <Button variant="secondary" disabled={upload.isPending} onClick={() => input.current?.click()}>
              <ImageUp aria-hidden="true" />
              {hasPhoto ? 'Trocar foto' : 'Enviar foto'}
            </Button>
            {hasPhoto && (
              <Button variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate()}>
                <Trash2 aria-hidden="true" />
                Remover foto
              </Button>
            )}
          </div>
        )}
      </div>
    </Panel>
  )
}

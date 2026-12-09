import { BackspaceIcon, EnterIcon } from '../../components/ui/icons'
import { Key } from '../../components/ui/key'

type KeypadProps = {
  onDigit: (digit: string) => void
  onErase: () => void
  onSubmit: () => void
}

const rows = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
]

export function Keypad({ onDigit, onErase, onSubmit }: KeypadProps) {
  return (
    <div class="w-full bg-subtle px-3 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:hidden">
      <div class="flex flex-col gap-2">
        {rows.map((row) => (
          <div key={row.join('')} class="flex gap-2">
            {row.map((digit) => (
              <Key key={digit} onClick={() => onDigit(digit)}>
                {digit}
              </Key>
            ))}
          </div>
        ))}

        <div class="flex gap-2">
          <Key aria-label="Стереть" onClick={onErase}>
            <BackspaceIcon />
          </Key>
          <Key onClick={() => onDigit('0')}>0</Key>
          <Key accent aria-label="Ответить" onClick={onSubmit}>
            <EnterIcon />
          </Key>
        </div>
      </div>
    </div>
  )
}

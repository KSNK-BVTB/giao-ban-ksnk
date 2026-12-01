import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Laptop, Moon, Sun, ClipboardList, PlusCircle, PenTool } from 'lucide-react'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { ScrollArea } from './ui/scroll-area'

export function CommandMenu() {
  const navigate = useNavigate()
  const { setTheme } = useTheme()
  const { open, setOpen } = useSearch()

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder='Tìm kiếm chức năng...' />
      <CommandList>
        <ScrollArea type='hover' className='h-72 pe-1'>
          <CommandEmpty>Không tìm thấy kết quả.</CommandEmpty>
          <CommandGroup heading='Quản Lý Giao Ban'>
            <CommandItem
              value='Sổ Giao Ban'
              onSelect={() => runCommand(() => navigate({ to: '/giao-ban' }))}
            >
              <ClipboardList className='mr-2 h-4 w-4 text-emerald-600' />
              <span>Sổ Giao Ban</span>
            </CommandItem>
            <CommandItem
              value='Tạo Phiên Giao Ban Khoa KSNK'
              onSelect={() =>
                runCommand(() =>
                  navigate({ to: '/giao-ban/new', search: { type: 'ksnk' } })
                )
              }
            >
              <PlusCircle className='mr-2 h-4 w-4 text-emerald-600' />
              <span>Tạo Giao Ban Khoa KSNK (Hàng tuần)</span>
            </CommandItem>
            <CommandItem
              value='Tạo Phiên Giao Ban Tổ Nhà Sạch'
              onSelect={() =>
                runCommand(() =>
                  navigate({ to: '/giao-ban/new', search: { type: 'nha_sach' } })
                )
              }
            >
              <PlusCircle className='mr-2 h-4 w-4 text-sky-600' />
              <span>Tạo Giao Ban Tổ Nhà Sạch (Hàng tháng)</span>
            </CommandItem>
            <CommandItem
              value='Cài Đặt Chữ Ký'
              onSelect={() => runCommand(() => navigate({ to: '/giao-ban/settings' }))}
            >
              <PenTool className='mr-2 h-4 w-4 text-emerald-600' />
              <span>Cài Đặt Chữ Ký</span>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading='Giao diện'>
            <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
              <Sun className='mr-2 h-4 w-4' /> <span>Sáng</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
              <Moon className='mr-2 h-4 w-4' /> <span>Tối</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('system'))}>
              <Laptop className='mr-2 h-4 w-4' /> <span>Hệ thống</span>
            </CommandItem>
          </CommandGroup>
        </ScrollArea>
      </CommandList>
    </CommandDialog>
  )
}

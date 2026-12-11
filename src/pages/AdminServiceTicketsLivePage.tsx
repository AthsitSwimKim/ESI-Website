import { AdminTicketDataProvider } from '@/components/admin/AdminTicketDataProvider'
import { AdminServiceTicketsPage } from '@/pages/AdminServiceTicketsPage'
export function AdminServiceTicketsLivePage() {
  return (
    <AdminTicketDataProvider>
      <AdminServiceTicketsPage />
    </AdminTicketDataProvider>
  )
}

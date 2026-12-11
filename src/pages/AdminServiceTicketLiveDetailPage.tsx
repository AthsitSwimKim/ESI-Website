import { AdminTicketDataProvider } from '@/components/admin/AdminTicketDataProvider'
import { AdminServiceTicketDetailPage } from '@/pages/AdminServiceTicketDetailPage'
import { useParams } from 'react-router-dom'
export function AdminServiceTicketLiveDetailPage() {
  const { ticketId } = useParams()
  return (
    <AdminTicketDataProvider key={ticketId}>
      <AdminServiceTicketDetailPage />
    </AdminTicketDataProvider>
  )
}

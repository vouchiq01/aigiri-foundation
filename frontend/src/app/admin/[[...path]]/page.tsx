import { AdminApp } from '@/components/admin/AdminApp'
export default async function AdminPage({ params }: { params: Promise<{ path?: string[] }> }) { return <AdminApp path={(await params).path ?? []} /> }

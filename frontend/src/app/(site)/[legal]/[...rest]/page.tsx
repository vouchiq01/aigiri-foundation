import { notFound } from 'next/navigation'
/** Any longer address that leads nowhere still gets the site's own frame and menu. */
export default function Nowhere() { notFound() }

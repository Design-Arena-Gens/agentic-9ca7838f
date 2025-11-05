export const metadata = {
  title: 'Robotic Arm Simulation',
  description: 'Robotic arm that picks and sorts boxes by color',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0, overflow: 'hidden' }}>{children}</body>
    </html>
  )
}

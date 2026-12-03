export default function Example({ go }) {
  return (
    <a href="/" onClick={(e) => { e.preventDefault(); go('/') }} style={{ display: 'block', padding: 24, color: '#1d2145', textDecoration: 'none', fontFamily: 'Fredoka, sans-serif' }}>
      <h1 style={{ fontSize: 150, lineHeight: 1, margin: 0 }}>EXAMPLE PAGE</h1>
    </a>
  )
}

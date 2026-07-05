import React, { useEffect, useState } from 'react'

export default function PCInfo() {
  const [info, setInfo] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadInfo() {
      try {
        const data = await window.cs.getFullSystemInfo()
        setInfo(data)
      } catch (e) {
        console.error(e)
      }
      setLoading(false)
    }
    loadInfo()
  }, [])

  if (loading) {
    return (
      <div className="page-container animate-fade-up">
        <div className="page-header">
          <div className="page-title">My PC Information</div>
          <div className="page-desc">Fetching deep hardware telemetry...</div>
        </div>
      </div>
    )
  }

  if (!info || !info.CPU) {
    return (
      <div className="page-container animate-fade-up">
        <div className="page-header">
          <div className="page-title">My PC Information</div>
          <div className="page-desc">Failed to load hardware info.</div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container animate-fade-up">
      <div className="page-header">
        <div className="page-title">My PC Information</div>
        <div className="page-desc">Comprehensive breakdown of your system hardware and OS.</div>
      </div>

      <div className="bento-grid">
        {/* CPU */}
        <div className="card bento-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ fontSize: 28 }}>🧠</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-1)' }}>Processor</div>
          </div>
          <div style={{ color: 'var(--text-2)', marginBottom: 8 }}>{info.CPU.Name}</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase' }}>Cores / Threads</div>
              <div style={{ fontWeight: 600 }}>{info.CPU.Cores} / {info.CPU.Threads}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase' }}>Max Clock</div>
              <div style={{ fontWeight: 600 }}>{info.CPU.ClockSpeed}</div>
            </div>
          </div>
        </div>

        {/* GPU */}
        <div className="card bento-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ fontSize: 28 }}>🎮</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-1)' }}>Graphics</div>
          </div>
          {info.GPU.map((g, idx) => (
            <div key={idx} style={{ marginBottom: 16 }}>
              <div style={{ color: 'var(--text-2)', marginBottom: 8 }}>{g.Name}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase' }}>VRAM</div>
                  <div style={{ fontWeight: 600 }}>{g.VRAM}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase' }}>Driver</div>
                  <div style={{ fontWeight: 600 }}>{g.DriverVersion}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* RAM */}
        <div className="card bento-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ fontSize: 28 }}>⚡</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-1)' }}>Memory</div>
          </div>
          <div style={{ fontSize: 36, fontWeight: 700, color: 'var(--brand)', marginBottom: 16 }}>
            {info.RAM.TotalGB} GB
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase' }}>Speed</div>
              <div style={{ fontWeight: 600 }}>{info.RAM.Speed}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase' }}>Sticks</div>
              <div style={{ fontWeight: 600 }}>{info.RAM.Sticks}</div>
            </div>
          </div>
        </div>

        {/* OS */}
        <div className="card bento-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ fontSize: 28 }}>🪟</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-1)' }}>Operating System</div>
          </div>
          <div style={{ color: 'var(--text-2)', marginBottom: 8 }}>{info.OS.Name} ({info.OS.Architecture})</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase' }}>Version</div>
              <div style={{ fontWeight: 600 }}>{info.OS.Version} (Build {info.OS.Build})</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'uppercase' }}>Installed</div>
              <div style={{ fontWeight: 600 }}>{info.OS.InstallDate}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

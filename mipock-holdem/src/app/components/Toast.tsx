export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="toast" role="status">
      <div>{message}</div>
      <button type="button" className="btn btn-ghost" onClick={onClose} style={{ marginTop: 8 }}>
        关闭
      </button>
    </div>
  )
}

'use client';

interface Props {
  user: any;
  onClose: () => void;
  onConfirm: (id: number) => void;
}

export default function LockUserModal({ user, onClose, onConfirm }: Props) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-white rounded-3xl p-8 max-w-md w-full">
        <h3 className="text-2xl font-bold mb-2">
        
          {user.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
        </h3>
        <p className="text-gray-600 mb-8">
          Bạn có chắc muốn { user.isActive ? 'khóa' : 'mở khóa'} tài khoản của <strong>{user.name}</strong> không?
        </p>
        <div className="flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 border rounded-2xl">Hủy</button>
          <button
            onClick={() => { onConfirm(user.id); onClose(); }}
            className={`flex-1 py-4 text-white rounded-2xl font-medium ${user.isActive ? 'bg-red-600' : 'bg-green-600'}`}
         
          >
            {user.isActive? 'Xác nhận khóa' : 'Xác nhận mở khóa'}
          </button>
        </div>
      </div>
    </div>
  );
}
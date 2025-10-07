'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/utils/cn';

interface PaymentQRCodeProps {
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  amount: number;
  currency: string;
  eventName: string;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  className?: string;
}

export default function PaymentQRCode({
  bankName,
  bankAccountName,
  bankAccountNumber,
  amount,
  currency,
  eventName,
  guestName,
  guestEmail,
  guestPhone,
  className
}: PaymentQRCodeProps) {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Tạo QR theo chuẩn VietQR (NAPAS) dựa trên BIN ngân hàng + STK
    // Tài liệu: https://api.vietqr.io / https://img.vietqr.io
    const bankBins: Record<string, string> = {
      // Danh sách phổ biến
      'vietcombank': '970436',
      'vcb': '970436',
      'techcombank': '970407',
      'tcb': '970407',
      'bidv': '970418',
      'vietinbank': '970415',
      'ctg': '970415',
      'acb': '970416',
      'mbbank': '970422',
      'mb': '970422',
      'agribank': '970405',
      'vpbank': '970432',
      'sacombank': '970403',
      'tpbank': '970423',
      'shb': '970443',
      'hdbank': '970437',
      'ocb': '970448',
      'vib': '970441',
      'seabank': '970440'
    };

    const normalizedName = (bankName || '').toLowerCase().trim();
    const words = normalizedName.split(/\s+/);
    const primaryKey = words.join(''); // ví dụ: "vietcombank"
    const fallbackKey = words[0] || '';
    const bin = bankBins[primaryKey] || bankBins[fallbackKey] || '';

    // Tạo nội dung chuyển khoản với format: guest.name guest.email pay for event.name
    let note = '';
    if (guestName && guestEmail) {
      note = `${guestName} ${guestEmail} pay for ${eventName}`;
    }
    
    const encodedNote = encodeURIComponent(note);
    const encodedAccountName = encodeURIComponent(bankAccountName || '');

    // VietQR chỉ hỗ trợ VND, số tiền là số nguyên
    const amountParam = currency?.toUpperCase() === 'VND' && amount > 0
      ? `&amount=${Math.round(amount)}`
      : '';

    if (bin && bankAccountNumber) {
      // Sử dụng ảnh QR từ VietQR (kích thước sẽ theo <img> CSS)
      const url = `https://img.vietqr.io/image/${bin}-${bankAccountNumber}-compact2.png?addInfo=${encodedNote}&accountName=${encodedAccountName}${amountParam}`;
      setQrCodeUrl(url);
      setIsLoading(false);
      return;
    }

    // Fallback: tạo QR text đơn giản để hiển thị thông tin nếu thiếu BIN
    const fallbackText = `Bank: ${bankName}\nAccount: ${bankAccountName}\nNumber: ${bankAccountNumber}\nAmount: ${amount} ${currency}\nNote: ${note}`;
    const fallbackUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(fallbackText)}`;
    setQrCodeUrl(fallbackUrl);
    setIsLoading(false);
  }, [bankName, bankAccountName, bankAccountNumber, amount, currency, eventName]);

  if (isLoading) {
    return (
      <div className={cn("flex items-center justify-center p-4", className)}>
        <div className="animate-pulse">
          <div className="w-48 h-48 bg-gray-200 rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("bg-white rounded-lg border border-gray-200 p-4", className)}>
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">
          💳 Payment QR Code
        </h3>
        
        <div className="flex justify-center mb-4">
          <div className="bg-white p-3 rounded-lg shadow-sm border">
            <img
              src={qrCodeUrl}
              alt="Payment QR Code"
              className="w-48 h-48"
              onError={(e) => {
                // Fallback cuối cùng: render QR bằng dịch vụ công khai với chuỗi thông tin
                let fallbackNote = '';
                if (guestName && guestEmail) {
                  fallbackNote = `${guestName} ${guestEmail} pay for ${eventName}`;
                }
                const fallbackText = `Bank: ${bankName}\nAccount: ${bankAccountName}\nNumber: ${bankAccountNumber}\nAmount: ${amount} ${currency}\nNote: ${fallbackNote}`;
                const finalFallback = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(fallbackText)}`;
                e.currentTarget.src = finalFallback;
              }}
            />
          </div>
        </div>

        <div className="space-y-2 text-sm text-gray-600">
          <div className="flex justify-between">
            <span className="font-medium">Bank:</span>
            <span>{bankName}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Account:</span>
            <span>{bankAccountName}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Number:</span>
            <span className="font-mono">{bankAccountNumber}</span>
          </div>
          <div className="flex justify-between font-semibold text-lg">
            <span>Amount:</span>
            <span className="text-green-600">
              {amount.toLocaleString()} {currency}
            </span>
          </div>
        </div>

        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-xs text-blue-700">
            📱 Scan this QR code with your banking app to make payment
          </p>
        </div>
      </div>
    </div>
  );
}

BEGIN;

INSERT INTO public.products (name, description, price, stock_quantity, image_url)
VALUES
('Kablosuz Mouse', 'Ergonomik kablosuz optik mouse', 499.90, 45, '/products/wireless-mouse.jpg'),
('Mekanik Klavye', 'RGB aydınlatmalı mekanik klavye', 1899.90, 20, '/products/mechanical-keyboard.jpg'),
('USB-C Hub', '6 portlu çok fonksiyonlu USB-C hub', 899.90, 30, '/products/usb-c-hub.jpg'),
('Bluetooth Kulaklık', 'Kablosuz stereo kulaklık', 1499.90, 15, '/products/bluetooth-headphones.jpg'),
('Laptop Standı', 'Ayarlanabilir alüminyum laptop standı', 749.90, 25, '/products/laptop-stand.jpg'),
('Webcam', '1080p Full HD webcam', 1299.90, 12, '/products/webcam.jpg'),
('USB-C Şarj Kablosu', '2 metre hızlı şarj kablosu', 249.90, 80, '/products/usb-c-cable.jpg'),
('Powerbank', '10000 mAh taşınabilir şarj cihazı', 999.90, 35, '/products/powerbank.jpg'),
('Mouse Pad', 'Geniş kaymaz masa matı', 349.90, 50, '/products/mouse-pad.jpg'),
('Taşınabilir SSD', '1 TB harici SSD', 3499.90, 8, '/products/portable-ssd.jpg'),
('Monitör Standı', 'Masaüstü monitör yükseltici', 599.90, 0, '/products/monitor-stand.jpg'),
('Bluetooth Hoparlör', 'Taşınabilir kablosuz hoparlör', 1199.90, 0, '/products/bluetooth-speaker.jpg');

COMMIT;

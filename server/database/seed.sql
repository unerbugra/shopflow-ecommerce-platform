BEGIN;

INSERT INTO public.products (name, description, price, stock_quantity)
VALUES
('Kablosuz Mouse', 'Ergonomik kablosuz optik mouse', 499.90, 45),
('Mekanik Klavye', 'RGB aydınlatmalı mekanik klavye', 1899.90, 20),
('USB-C Hub', '6 portlu çok fonksiyonlu USB-C hub', 899.90, 30),
('Bluetooth Kulaklık', 'Kablosuz stereo kulaklık', 1499.90, 15),
('Laptop Standı', 'Ayarlanabilir alüminyum laptop standı', 749.90, 25),
('Webcam', '1080p Full HD webcam', 1299.90, 12),
('USB-C Şarj Kablosu', '2 metre hızlı şarj kablosu', 249.90, 80),
('Powerbank', '10000 mAh taşınabilir şarj cihazı', 999.90, 35),
('Mouse Pad', 'Geniş kaymaz masa matı', 349.90, 50),
('Taşınabilir SSD', '1 TB harici SSD', 3499.90, 8),
('Monitör Standı', 'Masaüstü monitör yükseltici', 599.90, 0),
('Bluetooth Hoparlör', 'Taşınabilir kablosuz hoparlör', 1199.90, 0);

COMMIT;

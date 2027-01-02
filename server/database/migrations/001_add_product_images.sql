BEGIN;

ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS image_url TEXT;

UPDATE public.products AS p
SET image_url = v.image_url
FROM (VALUES
    ('Kablosuz Mouse', '/products/wireless-mouse.jpg'),
    ('Mekanik Klavye', '/products/mechanical-keyboard.jpg'),
    ('USB-C Hub', '/products/usb-c-hub.jpg'),
    ('Bluetooth Kulaklık', '/products/bluetooth-headphones.jpg'),
    ('Laptop Standı', '/products/laptop-stand.jpg'),
    ('Webcam', '/products/webcam.jpg'),
    ('USB-C Şarj Kablosu', '/products/usb-c-cable.jpg'),
    ('Powerbank', '/products/powerbank.jpg'),
    ('Mouse Pad', '/products/mouse-pad.jpg'),
    ('Taşınabilir SSD', '/products/portable-ssd.jpg'),
    ('Monitör Standı', '/products/monitor-stand.jpg'),
    ('Bluetooth Hoparlör', '/products/bluetooth-speaker.jpg')
) AS v(name, image_url)
WHERE p.name = v.name;

COMMIT;

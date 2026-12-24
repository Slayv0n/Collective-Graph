UPDATE users
SET hash_password = '$2a$10$vU46iluEIPAzlYXHn8PteOYVb8hnnAof1gLAWNVDgybZuz5udEhxW'
WHERE email LIKE '%@cograph.local'
  AND (hash_password IS NULL
       OR hash_password = ''
       OR hash_password = '$2y$10$wH8mU8b6r1a3V3wN0X/6nO2yY3nW1K6eV7rN2pM0xZ4cL5bK8qR9a');

-- ### 1. TABLE DES ÉTABLISSEMENTS ###
-- Stocke les informations sur chaque bar/restaurant (notre "tenant").
CREATE TABLE establishments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    name VARCHAR(255) NOT NULL,
    logo_url TEXT,
    wifi_details TEXT,
    opening_hours JSONB
);
COMMENT ON TABLE "public"."establishments" IS 'Stores information about each bar/restaurant (tenant).';

-- ### 2. TABLE DES PROFILS UTILISATEURS ###
-- Étend la table `auth.users` de Supabase avec des métadonnées spécifiques à l'application.
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    establishment_id UUID REFERENCES establishments(id) ON DELETE SET NULL,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'manager', 'server', 'client')),
    first_name VARCHAR(255),
    last_name VARCHAR(255)
);
COMMENT ON TABLE "public"."profiles" IS 'Extends Supabase auth.users with app-specific metadata like role and establishment.';

-- ### 3. TABLE DES CATÉGORIES DE PRODUITS ###
CREATE TABLE categories (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    establishment_id UUID NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
    name TEXT NOT NULL
);
COMMENT ON TABLE "public"."categories" IS 'Product categories for a specific establishment (e.g., Drinks, Food).';

-- ### 4. TABLE DES PRODUITS ###
CREATE TABLE products (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    establishment_id UUID NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
    category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    image_url TEXT,
    stock_quantity INT DEFAULT 0,
    is_available BOOLEAN DEFAULT TRUE
);
COMMENT ON TABLE "public"."products" IS 'Lists all products for a given establishment.';

-- ### 5. TABLE DES COMMANDES ###
CREATE TABLE orders (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    establishment_id UUID NOT NULL REFERENCES establishments(id) ON DELETE CASCADE,
    -- client_id peut être NULL pour les commandes anonymes
    client_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'in_preparation', 'ready', 'served', 'paid', 'cancelled')),
    total_amount DECIMAL(10, 2) NOT NULL,
    payment_method TEXT,
    table_number VARCHAR(50)
);
COMMENT ON TABLE "public"."orders" IS 'Represents a single customer order.';

-- ### 6. TABLE DES ARTICLES DE COMMANDE ###
-- Table de liaison pour la relation plusieurs-à-plusieurs entre commandes et produits.
CREATE TABLE order_items (
    id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL -- Prix au moment de la commande
);
COMMENT ON TABLE "public"."order_items" IS 'Junction table for many-to-many relationship between orders and products.';

-- ### SÉCURITÉ : ACTIVATION DE ROW-LEVEL SECURITY (RLS) ###
-- C'est la clé de notre architecture multi-tenant.
ALTER TABLE establishments ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY; -- Via la jointure avec `orders`

-- ### FONCTION HELPER : OBTENIR L'ID DE L'ÉTABLISSEMENT DE L'UTILISATEUR ACTUEL ###
-- Simplifie l'écriture des politiques RLS.
CREATE OR REPLACE FUNCTION auth.get_current_establishment_id()
RETURNS UUID
LANGUAGE sql STABLE
AS $$
  SELECT establishment_id FROM public.profiles WHERE id = auth.uid();
$$;

-- ### POLITIQUES RLS ###

-- Les super-admins peuvent tout voir/faire.
CREATE POLICY "Super-admins can do everything"
ON establishments FOR ALL
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin'));

CREATE POLICY "Super-admins can do everything"
ON profiles FOR ALL
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'super_admin'));

-- Les gérants peuvent voir/gérer leur propre établissement.
CREATE POLICY "Managers can view their own establishment"
ON establishments FOR SELECT
USING (id = auth.get_current_establishment_id());

CREATE POLICY "Managers can update their own establishment"
ON establishments FOR UPDATE
USING (id = auth.get_current_establishment_id());

-- Les utilisateurs peuvent voir/gérer leur propre profil.
CREATE POLICY "Users can view their own profile"
ON profiles FOR SELECT
USING (id = auth.uid());

CREATE POLICY "Users can update their own profile"
ON profiles FOR UPDATE
USING (id = auth.uid());

-- Les gérants peuvent voir les profils des employés de leur établissement.
CREATE POLICY "Managers can view profiles of their establishment"
ON profiles FOR SELECT
USING (establishment_id = auth.get_current_establishment_id());

-- RLS pour les tables liées à un établissement.
-- La logique est la même : les utilisateurs ne peuvent interagir qu'avec les données de leur propre établissement.
CREATE POLICY "Enable access based on establishment"
ON categories FOR ALL
USING (establishment_id = auth.get_current_establishment_id());

CREATE POLICY "Enable access based on establishment"
ON products FOR ALL
USING (establishment_id = auth.get_current_establishment_id());

CREATE POLICY "Enable access based on establishment"
ON orders FOR ALL
USING (establishment_id = auth.get_current_establishment_id());

-- Pour order_items, l'accès est dérivé de la commande à laquelle il appartient.
CREATE POLICY "Enable access based on order's establishment"
ON order_items FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM orders
    WHERE orders.id = order_items.order_id
      AND orders.establishment_id = auth.get_current_establishment_id()
  )
);

-- Politique d'accès public pour la lecture (clients non authentifiés)
-- N'importe qui peut lire les catégories et produits, car on a besoin de les afficher avant la commande.
-- La sélection se fera au niveau de l'API (ex: `...where establishment_id = ?`)
CREATE POLICY "Allow public read access"
ON categories FOR SELECT
USING (true);

CREATE POLICY "Allow public read access"
ON products FOR SELECT
USING (true);

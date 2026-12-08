--
-- PostgreSQL database dump
--

\restrict QrG2ymoyfnfQBnDtGAuIJqoFnQXV0G4XmHnoscfmKe7KLxg69gChfcqKellXglo

-- Dumped from database version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: administratorius; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.administratorius (
    vardas character varying(255) NOT NULL,
    pavarde character varying(255) NOT NULL,
    elektroninis_pastas character varying(255) NOT NULL,
    slaptazodis character varying(255) NOT NULL,
    telefono_numeris character varying(255),
    registracijos_data date NOT NULL,
    nuotrauka character varying(255),
    id_naudotojas integer NOT NULL,
    darbo_pradzia date NOT NULL,
    darbo_pabaiga date
);


--
-- Name: apdovanojimas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.apdovanojimas (
    id_apdovanojimas integer NOT NULL,
    pavadinimas character varying(255) NOT NULL,
    kriterijus character varying(255) NOT NULL,
    suteikiami_taskai integer NOT NULL,
    fk_kursas integer NOT NULL
);


--
-- Name: apdovanojimas_id_apdovanojimas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.apdovanojimas_id_apdovanojimas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: apdovanojimas_id_apdovanojimas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.apdovanojimas_id_apdovanojimas_seq OWNED BY public.apdovanojimas.id_apdovanojimas;


--
-- Name: atsakymas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.atsakymas (
    id_atsakymas integer NOT NULL,
    irasytas_atsakymas character varying(255),
    ivertinimas double precision,
    di_komentaras character varying(255),
    fk_testo_bandymas integer NOT NULL,
    fk_klausimas integer NOT NULL
);


--
-- Name: atsakymas_id_atsakymas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.atsakymas_id_atsakymas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: atsakymas_id_atsakymas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.atsakymas_id_atsakymas_seq OWNED BY public.atsakymas.id_atsakymas;


--
-- Name: atsakymo_variantas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.atsakymo_variantas (
    id_atsakymo_variantas integer NOT NULL,
    tekstas character varying(255) NOT NULL,
    teisingas boolean NOT NULL,
    fk_klausimas integer NOT NULL
);


--
-- Name: atsakymo_variantas_id_atsakymo_variantas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.atsakymo_variantas_id_atsakymo_variantas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: atsakymo_variantas_id_atsakymo_variantas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.atsakymo_variantas_id_atsakymo_variantas_seq OWNED BY public.atsakymo_variantas.id_atsakymo_variantas;


--
-- Name: bandymo_busena; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bandymo_busena (
    id_bandymo_busena integer NOT NULL,
    name character varying(255) NOT NULL
);


--
-- Name: dalyvis; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dalyvis (
    id_dalyvis integer NOT NULL,
    registracijos_data date NOT NULL,
    baigtumo_procentas double precision DEFAULT '0'::double precision NOT NULL,
    rizikos_lygis double precision DEFAULT '0'::double precision NOT NULL,
    paskutinis_aktyvumas timestamp without time zone NOT NULL,
    busena integer NOT NULL,
    fk_kursas integer NOT NULL,
    fk_studentas integer NOT NULL
);


--
-- Name: dalyvis_id_dalyvis_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.dalyvis_id_dalyvis_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: dalyvis_id_dalyvis_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.dalyvis_id_dalyvis_seq OWNED BY public.dalyvis.id_dalyvis;


--
-- Name: destytojas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.destytojas (
    vardas character varying(255) NOT NULL,
    pavarde character varying(255) NOT NULL,
    elektroninis_pastas character varying(255) NOT NULL,
    slaptazodis character varying(255) NOT NULL,
    telefono_numeris character varying(255),
    registracijos_data date NOT NULL,
    nuotrauka character varying(255),
    id_naudotojas integer NOT NULL,
    pareigos character varying(255)
);


--
-- Name: gautas_apdovanojimas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gautas_apdovanojimas (
    id_gautas_apdovanojimas integer NOT NULL,
    suteikimo_data date NOT NULL,
    fk_apdovanojimas integer NOT NULL,
    fk_studentas integer NOT NULL,
    fk_administratorius integer NOT NULL
);


--
-- Name: gautas_apdovanojimas_id_gautas_apdovanojimas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.gautas_apdovanojimas_id_gautas_apdovanojimas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: gautas_apdovanojimas_id_gautas_apdovanojimas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.gautas_apdovanojimas_id_gautas_apdovanojimas_seq OWNED BY public.gautas_apdovanojimas.id_gautas_apdovanojimas;


--
-- Name: kategorija; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.kategorija (
    id_kategorija integer NOT NULL,
    pavadinimas character varying(255) NOT NULL,
    aprasymas character varying(255)
);


--
-- Name: kategorija_id_kategorija_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.kategorija_id_kategorija_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: kategorija_id_kategorija_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.kategorija_id_kategorija_seq OWNED BY public.kategorija.id_kategorija;


--
-- Name: klausimas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.klausimas (
    id_klausimas integer NOT NULL,
    tekstas character varying(255) NOT NULL,
    teisingas_atsakymas character varying(255),
    maksimalus_ivertinimas integer NOT NULL,
    tipas integer NOT NULL,
    fk_testas integer NOT NULL
);


--
-- Name: klausimas_id_klausimas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.klausimas_id_klausimas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: klausimas_id_klausimas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.klausimas_id_klausimas_seq OWNED BY public.klausimas.id_klausimas;


--
-- Name: klausimo_tipas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.klausimo_tipas (
    id_klausimo_tipas integer NOT NULL,
    name character varying(255) NOT NULL
);


--
-- Name: kursas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.kursas (
    id_kursas integer NOT NULL,
    pavadinimas character varying(255) NOT NULL,
    aprasymas character varying(255) NOT NULL,
    reikalavimai character varying(255),
    sudetingumo_lygis integer NOT NULL,
    busena integer NOT NULL,
    fk_destytojas integer NOT NULL,
    fk_administratorius integer
);


--
-- Name: kursas_id_kursas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.kursas_id_kursas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: kursas_id_kursas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.kursas_id_kursas_seq OWNED BY public.kursas.id_kursas;


--
-- Name: kurso_busena; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.kurso_busena (
    id_kurso_busena integer NOT NULL,
    name character varying(255) NOT NULL
);


--
-- Name: kurso_kategorija; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.kurso_kategorija (
    fk_kursas integer NOT NULL,
    fk_kategorija integer NOT NULL
);


--
-- Name: naudotojas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.naudotojas (
    vardas character varying(255) NOT NULL,
    pavarde character varying(255) NOT NULL,
    elektroninis_pastas character varying(255) NOT NULL,
    slaptazodis character varying(255) NOT NULL,
    telefono_numeris character varying(255),
    registracijos_data date NOT NULL,
    nuotrauka character varying(255),
    id_naudotojas integer NOT NULL
);


--
-- Name: naudotojas_id_naudotojas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.naudotojas_id_naudotojas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: naudotojas_id_naudotojas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.naudotojas_id_naudotojas_seq OWNED BY public.naudotojas.id_naudotojas;


--
-- Name: pasirenka; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pasirenka (
    fk_atsakymas integer NOT NULL,
    fk_atsakymo_variantas integer NOT NULL
);


--
-- Name: registracijos_busena; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.registracijos_busena (
    id_registracijos_busena integer NOT NULL,
    name character varying(255) NOT NULL
);


--
-- Name: sertifikatas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sertifikatas (
    id_sertifikatas integer NOT NULL,
    unikalus_kodas character varying(255) NOT NULL,
    isdavimo_data date NOT NULL,
    galutinis_pazymys double precision NOT NULL,
    fk_studentas integer NOT NULL,
    fk_kursas integer NOT NULL
);


--
-- Name: sertifikatas_id_sertifikatas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sertifikatas_id_sertifikatas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: sertifikatas_id_sertifikatas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sertifikatas_id_sertifikatas_seq OWNED BY public.sertifikatas.id_sertifikatas;


--
-- Name: sprendimas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sprendimas (
    id_sprendimas integer NOT NULL,
    pateikimo_data timestamp without time zone NOT NULL,
    failas character varying(255),
    tekstas character varying(255),
    ivertinimas double precision,
    komentaras character varying(255),
    vertino_di boolean DEFAULT false NOT NULL,
    busena integer NOT NULL,
    fk_uzduotis integer NOT NULL,
    fk_studentas integer NOT NULL
);


--
-- Name: sprendimas_id_sprendimas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sprendimas_id_sprendimas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: sprendimas_id_sprendimas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sprendimas_id_sprendimas_seq OWNED BY public.sprendimas.id_sprendimas;


--
-- Name: sprendimo_busena; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sprendimo_busena (
    id_sprendimo_busena integer NOT NULL,
    name character varying(255) NOT NULL
);


--
-- Name: studentas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.studentas (
    vardas character varying(255) NOT NULL,
    pavarde character varying(255) NOT NULL,
    elektroninis_pastas character varying(255) NOT NULL,
    slaptazodis character varying(255) NOT NULL,
    telefono_numeris character varying(255),
    registracijos_data date NOT NULL,
    nuotrauka character varying(255),
    id_naudotojas integer NOT NULL,
    pazangos_taskai integer DEFAULT 0 NOT NULL
);


--
-- Name: studento_kategorija; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.studento_kategorija (
    fk_studentas integer NOT NULL,
    fk_kategorija integer NOT NULL
);


--
-- Name: sudetingumo_lygis; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sudetingumo_lygis (
    id_sudetingumo_lygis integer NOT NULL,
    name character varying(255) NOT NULL
);


--
-- Name: testas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.testas (
    id_testas integer NOT NULL,
    pavadinimas character varying(255) NOT NULL,
    aprasymas character varying(255),
    atidarymo_data date NOT NULL,
    uzdarymo_data date NOT NULL,
    laiko_limitas integer NOT NULL,
    bandymu_kiekis integer NOT NULL,
    fk_uzsiemimas integer NOT NULL
);


--
-- Name: testas_id_testas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.testas_id_testas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: testas_id_testas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.testas_id_testas_seq OWNED BY public.testas.id_testas;


--
-- Name: testo_bandymas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.testo_bandymas (
    id_testo_bandymas integer NOT NULL,
    pradzios_laikas timestamp without time zone NOT NULL,
    pabaigos_laikas timestamp without time zone,
    bendras_ivertinimas double precision,
    busena integer NOT NULL,
    fk_studentas integer NOT NULL,
    fk_testas integer NOT NULL
);


--
-- Name: testo_bandymas_id_testo_bandymas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.testo_bandymas_id_testo_bandymas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: testo_bandymas_id_testo_bandymas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.testo_bandymas_id_testo_bandymas_seq OWNED BY public.testo_bandymas.id_testo_bandymas;


--
-- Name: uzduotis; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.uzduotis (
    id_uzduotis integer NOT NULL,
    pavadinimas character varying(255) NOT NULL,
    aprasymas character varying(255) NOT NULL,
    atidarymo_data date NOT NULL,
    uzdarymo_data date NOT NULL,
    maksimalus_ivertinimas integer NOT NULL,
    fk_uzsiemimas integer NOT NULL
);


--
-- Name: uzduotis_id_uzduotis_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.uzduotis_id_uzduotis_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: uzduotis_id_uzduotis_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.uzduotis_id_uzduotis_seq OWNED BY public.uzduotis.id_uzduotis;


--
-- Name: uzsiemimas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.uzsiemimas (
    id_uzsiemimas integer NOT NULL,
    pavadinimas character varying(255) NOT NULL,
    mokomoji_medziaga character varying(255),
    eiles_numeris integer NOT NULL,
    fk_kursas integer NOT NULL
);


--
-- Name: uzsiemimas_id_uzsiemimas_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.uzsiemimas_id_uzsiemimas_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: uzsiemimas_id_uzsiemimas_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.uzsiemimas_id_uzsiemimas_seq OWNED BY public.uzsiemimas.id_uzsiemimas;


--
-- Name: apdovanojimas id_apdovanojimas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.apdovanojimas ALTER COLUMN id_apdovanojimas SET DEFAULT nextval('public.apdovanojimas_id_apdovanojimas_seq'::regclass);


--
-- Name: atsakymas id_atsakymas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atsakymas ALTER COLUMN id_atsakymas SET DEFAULT nextval('public.atsakymas_id_atsakymas_seq'::regclass);


--
-- Name: atsakymo_variantas id_atsakymo_variantas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atsakymo_variantas ALTER COLUMN id_atsakymo_variantas SET DEFAULT nextval('public.atsakymo_variantas_id_atsakymo_variantas_seq'::regclass);


--
-- Name: dalyvis id_dalyvis; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dalyvis ALTER COLUMN id_dalyvis SET DEFAULT nextval('public.dalyvis_id_dalyvis_seq'::regclass);


--
-- Name: gautas_apdovanojimas id_gautas_apdovanojimas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gautas_apdovanojimas ALTER COLUMN id_gautas_apdovanojimas SET DEFAULT nextval('public.gautas_apdovanojimas_id_gautas_apdovanojimas_seq'::regclass);


--
-- Name: kategorija id_kategorija; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kategorija ALTER COLUMN id_kategorija SET DEFAULT nextval('public.kategorija_id_kategorija_seq'::regclass);


--
-- Name: klausimas id_klausimas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.klausimas ALTER COLUMN id_klausimas SET DEFAULT nextval('public.klausimas_id_klausimas_seq'::regclass);


--
-- Name: kursas id_kursas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kursas ALTER COLUMN id_kursas SET DEFAULT nextval('public.kursas_id_kursas_seq'::regclass);


--
-- Name: naudotojas id_naudotojas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.naudotojas ALTER COLUMN id_naudotojas SET DEFAULT nextval('public.naudotojas_id_naudotojas_seq'::regclass);


--
-- Name: sertifikatas id_sertifikatas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sertifikatas ALTER COLUMN id_sertifikatas SET DEFAULT nextval('public.sertifikatas_id_sertifikatas_seq'::regclass);


--
-- Name: sprendimas id_sprendimas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sprendimas ALTER COLUMN id_sprendimas SET DEFAULT nextval('public.sprendimas_id_sprendimas_seq'::regclass);


--
-- Name: testas id_testas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.testas ALTER COLUMN id_testas SET DEFAULT nextval('public.testas_id_testas_seq'::regclass);


--
-- Name: testo_bandymas id_testo_bandymas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.testo_bandymas ALTER COLUMN id_testo_bandymas SET DEFAULT nextval('public.testo_bandymas_id_testo_bandymas_seq'::regclass);


--
-- Name: uzduotis id_uzduotis; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uzduotis ALTER COLUMN id_uzduotis SET DEFAULT nextval('public.uzduotis_id_uzduotis_seq'::regclass);


--
-- Name: uzsiemimas id_uzsiemimas; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uzsiemimas ALTER COLUMN id_uzsiemimas SET DEFAULT nextval('public.uzsiemimas_id_uzsiemimas_seq'::regclass);


--
-- Name: testo_bandymas PK_0276645d6b36e0dfe377a23b431; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.testo_bandymas
    ADD CONSTRAINT "PK_0276645d6b36e0dfe377a23b431" PRIMARY KEY (id_testo_bandymas);


--
-- Name: naudotojas PK_09be8b3ca064732fa44bf026a36; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.naudotojas
    ADD CONSTRAINT "PK_09be8b3ca064732fa44bf026a36" PRIMARY KEY (id_naudotojas);


--
-- Name: kursas PK_121ad238d6753a359035b5b6aa4; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kursas
    ADD CONSTRAINT "PK_121ad238d6753a359035b5b6aa4" PRIMARY KEY (id_kursas);


--
-- Name: dalyvis PK_23b3244539c8c3403465df30474; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dalyvis
    ADD CONSTRAINT "PK_23b3244539c8c3403465df30474" PRIMARY KEY (id_dalyvis);


--
-- Name: administratorius PK_26ccbb6f0b5363e8ba22f5a3b89; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administratorius
    ADD CONSTRAINT "PK_26ccbb6f0b5363e8ba22f5a3b89" PRIMARY KEY (id_naudotojas);


--
-- Name: sprendimas PK_36d17003a9ce44e0d154c225ddc; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sprendimas
    ADD CONSTRAINT "PK_36d17003a9ce44e0d154c225ddc" PRIMARY KEY (id_sprendimas);


--
-- Name: kurso_kategorija PK_373c52f2f614935940447e29f35; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kurso_kategorija
    ADD CONSTRAINT "PK_373c52f2f614935940447e29f35" PRIMARY KEY (fk_kursas, fk_kategorija);


--
-- Name: sprendimo_busena PK_379d1db5047ab6abfcd3b66ff03; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sprendimo_busena
    ADD CONSTRAINT "PK_379d1db5047ab6abfcd3b66ff03" PRIMARY KEY (id_sprendimo_busena);


--
-- Name: uzsiemimas PK_497cc91bf26f68a2d1a7523fb71; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uzsiemimas
    ADD CONSTRAINT "PK_497cc91bf26f68a2d1a7523fb71" PRIMARY KEY (id_uzsiemimas);


--
-- Name: klausimas PK_561a225b68ade1156012bf21211; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.klausimas
    ADD CONSTRAINT "PK_561a225b68ade1156012bf21211" PRIMARY KEY (id_klausimas);


--
-- Name: studento_kategorija PK_57846148a0696d2e5ccf31dfeca; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studento_kategorija
    ADD CONSTRAINT "PK_57846148a0696d2e5ccf31dfeca" PRIMARY KEY (fk_studentas, fk_kategorija);


--
-- Name: atsakymo_variantas PK_6f787f0a2169e68f579c8ddae3b; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atsakymo_variantas
    ADD CONSTRAINT "PK_6f787f0a2169e68f579c8ddae3b" PRIMARY KEY (id_atsakymo_variantas);


--
-- Name: studentas PK_7404e5082d0248b7cdb5a32974b; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studentas
    ADD CONSTRAINT "PK_7404e5082d0248b7cdb5a32974b" PRIMARY KEY (id_naudotojas);


--
-- Name: uzduotis PK_756b174615ddabba091cc630fdd; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uzduotis
    ADD CONSTRAINT "PK_756b174615ddabba091cc630fdd" PRIMARY KEY (id_uzduotis);


--
-- Name: bandymo_busena PK_7c8741cac21f57ed3adf03eb84b; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bandymo_busena
    ADD CONSTRAINT "PK_7c8741cac21f57ed3adf03eb84b" PRIMARY KEY (id_bandymo_busena);


--
-- Name: destytojas PK_7e276f3a0df190c7f532aff58e7; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.destytojas
    ADD CONSTRAINT "PK_7e276f3a0df190c7f532aff58e7" PRIMARY KEY (id_naudotojas);


--
-- Name: klausimo_tipas PK_8d3b2938ac7b31ce65fc63052c1; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.klausimo_tipas
    ADD CONSTRAINT "PK_8d3b2938ac7b31ce65fc63052c1" PRIMARY KEY (id_klausimo_tipas);


--
-- Name: apdovanojimas PK_8f49afd4be1ded6e5156ca67240; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.apdovanojimas
    ADD CONSTRAINT "PK_8f49afd4be1ded6e5156ca67240" PRIMARY KEY (id_apdovanojimas);


--
-- Name: sudetingumo_lygis PK_98e0a3b349b643f3c35b3a6d066; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sudetingumo_lygis
    ADD CONSTRAINT "PK_98e0a3b349b643f3c35b3a6d066" PRIMARY KEY (id_sudetingumo_lygis);


--
-- Name: testas PK_b24bf71565301f031708fa3f626; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.testas
    ADD CONSTRAINT "PK_b24bf71565301f031708fa3f626" PRIMARY KEY (id_testas);


--
-- Name: sertifikatas PK_d5efa41e9ad5c3fab2a79d68784; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sertifikatas
    ADD CONSTRAINT "PK_d5efa41e9ad5c3fab2a79d68784" PRIMARY KEY (id_sertifikatas);


--
-- Name: gautas_apdovanojimas PK_e4c6c293dbebe28da459269d2b5; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gautas_apdovanojimas
    ADD CONSTRAINT "PK_e4c6c293dbebe28da459269d2b5" PRIMARY KEY (id_gautas_apdovanojimas);


--
-- Name: registracijos_busena PK_e68f74ebf1cbbc83515e6d23755; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.registracijos_busena
    ADD CONSTRAINT "PK_e68f74ebf1cbbc83515e6d23755" PRIMARY KEY (id_registracijos_busena);


--
-- Name: kurso_busena PK_f5df4de43c27ed8c430bb0148e5; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kurso_busena
    ADD CONSTRAINT "PK_f5df4de43c27ed8c430bb0148e5" PRIMARY KEY (id_kurso_busena);


--
-- Name: pasirenka PK_f7591bc9bb64b20579a56e08fc2; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pasirenka
    ADD CONSTRAINT "PK_f7591bc9bb64b20579a56e08fc2" PRIMARY KEY (fk_atsakymas, fk_atsakymo_variantas);


--
-- Name: kategorija PK_fa5ea3b948b162223a45b886c18; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kategorija
    ADD CONSTRAINT "PK_fa5ea3b948b162223a45b886c18" PRIMARY KEY (id_kategorija);


--
-- Name: atsakymas PK_fb0b2b2da11415fc86f0e49aa29; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atsakymas
    ADD CONSTRAINT "PK_fb0b2b2da11415fc86f0e49aa29" PRIMARY KEY (id_atsakymas);


--
-- Name: naudotojas UQ_6e40f994ec66c1b6ab75ecb960a; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.naudotojas
    ADD CONSTRAINT "UQ_6e40f994ec66c1b6ab75ecb960a" UNIQUE (elektroninis_pastas);


--
-- Name: sertifikatas UQ_87ee4325a790246ac757856a89e; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sertifikatas
    ADD CONSTRAINT "UQ_87ee4325a790246ac757856a89e" UNIQUE (unikalus_kodas);


--
-- Name: studentas UQ_bc99ca6a3374f1fbfdb236e98ed; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studentas
    ADD CONSTRAINT "UQ_bc99ca6a3374f1fbfdb236e98ed" UNIQUE (elektroninis_pastas);


--
-- Name: destytojas UQ_bd731528702891617780d827290; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.destytojas
    ADD CONSTRAINT "UQ_bd731528702891617780d827290" UNIQUE (elektroninis_pastas);


--
-- Name: administratorius UQ_d9c5988a6c81d00d2561eb836c1; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administratorius
    ADD CONSTRAINT "UQ_d9c5988a6c81d00d2561eb836c1" UNIQUE (elektroninis_pastas);


--
-- Name: IDX_313f231b677d9ea1fda354b0e2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_313f231b677d9ea1fda354b0e2" ON public.kurso_kategorija USING btree (fk_kategorija);


--
-- Name: IDX_517084db0c809a4628b1237991; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_517084db0c809a4628b1237991" ON public.pasirenka USING btree (fk_atsakymo_variantas);


--
-- Name: IDX_5350ad3cba82baea65690d9a92; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_5350ad3cba82baea65690d9a92" ON public.pasirenka USING btree (fk_atsakymas);


--
-- Name: IDX_8139463856b99ab153e816eb14; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_8139463856b99ab153e816eb14" ON public.studento_kategorija USING btree (fk_studentas);


--
-- Name: IDX_c7e1aec6680ab3a3cbdfe499d0; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c7e1aec6680ab3a3cbdfe499d0" ON public.studento_kategorija USING btree (fk_kategorija);


--
-- Name: IDX_c8bd6b2c868e34b3ac3b95e9a3; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX "IDX_c8bd6b2c868e34b3ac3b95e9a3" ON public.kurso_kategorija USING btree (fk_kursas);


--
-- Name: klausimas FK_0e5330a2e615e93c82f76855766; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.klausimas
    ADD CONSTRAINT "FK_0e5330a2e615e93c82f76855766" FOREIGN KEY (tipas) REFERENCES public.klausimo_tipas(id_klausimo_tipas);


--
-- Name: atsakymas FK_1018b01760f791deeebb300abf2; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atsakymas
    ADD CONSTRAINT "FK_1018b01760f791deeebb300abf2" FOREIGN KEY (fk_klausimas) REFERENCES public.klausimas(id_klausimas) ON DELETE CASCADE;


--
-- Name: sertifikatas FK_2de1f72c05abd800ef91fc798fc; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sertifikatas
    ADD CONSTRAINT "FK_2de1f72c05abd800ef91fc798fc" FOREIGN KEY (fk_studentas) REFERENCES public.studentas(id_naudotojas) ON DELETE CASCADE;


--
-- Name: kurso_kategorija FK_313f231b677d9ea1fda354b0e2d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kurso_kategorija
    ADD CONSTRAINT "FK_313f231b677d9ea1fda354b0e2d" FOREIGN KEY (fk_kategorija) REFERENCES public.kategorija(id_kategorija) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: testas FK_34b7e0706080b4f76324af5b190; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.testas
    ADD CONSTRAINT "FK_34b7e0706080b4f76324af5b190" FOREIGN KEY (fk_uzsiemimas) REFERENCES public.uzsiemimas(id_uzsiemimas) ON DELETE CASCADE;


--
-- Name: apdovanojimas FK_4367a004b3f22e750c06d86f654; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.apdovanojimas
    ADD CONSTRAINT "FK_4367a004b3f22e750c06d86f654" FOREIGN KEY (fk_kursas) REFERENCES public.kursas(id_kursas) ON DELETE CASCADE;


--
-- Name: uzduotis FK_47ce55da96ce3f3b3f6001af844; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uzduotis
    ADD CONSTRAINT "FK_47ce55da96ce3f3b3f6001af844" FOREIGN KEY (fk_uzsiemimas) REFERENCES public.uzsiemimas(id_uzsiemimas) ON DELETE CASCADE;


--
-- Name: kursas FK_49f416010ad7b477685f1dc7729; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kursas
    ADD CONSTRAINT "FK_49f416010ad7b477685f1dc7729" FOREIGN KEY (busena) REFERENCES public.kurso_busena(id_kurso_busena);


--
-- Name: pasirenka FK_517084db0c809a4628b12379917; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pasirenka
    ADD CONSTRAINT "FK_517084db0c809a4628b12379917" FOREIGN KEY (fk_atsakymo_variantas) REFERENCES public.atsakymo_variantas(id_atsakymo_variantas) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: pasirenka FK_5350ad3cba82baea65690d9a924; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pasirenka
    ADD CONSTRAINT "FK_5350ad3cba82baea65690d9a924" FOREIGN KEY (fk_atsakymas) REFERENCES public.atsakymas(id_atsakymas) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: klausimas FK_5b2294e37efa4bada421a56788d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.klausimas
    ADD CONSTRAINT "FK_5b2294e37efa4bada421a56788d" FOREIGN KEY (fk_testas) REFERENCES public.testas(id_testas) ON DELETE CASCADE;


--
-- Name: testo_bandymas FK_5e80ecfca63b69b49913ca8d73c; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.testo_bandymas
    ADD CONSTRAINT "FK_5e80ecfca63b69b49913ca8d73c" FOREIGN KEY (busena) REFERENCES public.bandymo_busena(id_bandymo_busena);


--
-- Name: kursas FK_6bb4291154b5c94e42202a5f0b3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kursas
    ADD CONSTRAINT "FK_6bb4291154b5c94e42202a5f0b3" FOREIGN KEY (fk_administratorius) REFERENCES public.administratorius(id_naudotojas) ON DELETE SET NULL;


--
-- Name: gautas_apdovanojimas FK_7110fb25301f3becb13fc2b0cbd; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gautas_apdovanojimas
    ADD CONSTRAINT "FK_7110fb25301f3becb13fc2b0cbd" FOREIGN KEY (fk_apdovanojimas) REFERENCES public.apdovanojimas(id_apdovanojimas) ON DELETE CASCADE;


--
-- Name: kursas FK_723a547038469b91ba6c1270f5a; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kursas
    ADD CONSTRAINT "FK_723a547038469b91ba6c1270f5a" FOREIGN KEY (fk_destytojas) REFERENCES public.destytojas(id_naudotojas) ON DELETE RESTRICT;


--
-- Name: dalyvis FK_7d755d4b10bca53ed5033b879e6; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dalyvis
    ADD CONSTRAINT "FK_7d755d4b10bca53ed5033b879e6" FOREIGN KEY (fk_kursas) REFERENCES public.kursas(id_kursas) ON DELETE CASCADE;


--
-- Name: studento_kategorija FK_8139463856b99ab153e816eb145; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studento_kategorija
    ADD CONSTRAINT "FK_8139463856b99ab153e816eb145" FOREIGN KEY (fk_studentas) REFERENCES public.studentas(id_naudotojas) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: sprendimas FK_880611c0710e7a0a772950ae4c9; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sprendimas
    ADD CONSTRAINT "FK_880611c0710e7a0a772950ae4c9" FOREIGN KEY (fk_uzduotis) REFERENCES public.uzduotis(id_uzduotis) ON DELETE RESTRICT;


--
-- Name: testo_bandymas FK_89b60f2bc4984869249e83e1e5e; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.testo_bandymas
    ADD CONSTRAINT "FK_89b60f2bc4984869249e83e1e5e" FOREIGN KEY (fk_testas) REFERENCES public.testas(id_testas) ON DELETE CASCADE;


--
-- Name: atsakymo_variantas FK_9b5b0c38c562cd18b6a741107d3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atsakymo_variantas
    ADD CONSTRAINT "FK_9b5b0c38c562cd18b6a741107d3" FOREIGN KEY (fk_klausimas) REFERENCES public.klausimas(id_klausimas) ON DELETE CASCADE;


--
-- Name: gautas_apdovanojimas FK_9e4b100cd35aad29f48c09068ff; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gautas_apdovanojimas
    ADD CONSTRAINT "FK_9e4b100cd35aad29f48c09068ff" FOREIGN KEY (fk_administratorius) REFERENCES public.administratorius(id_naudotojas) ON DELETE CASCADE;


--
-- Name: sprendimas FK_adc55b71068ce54eddd16b2a1d3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sprendimas
    ADD CONSTRAINT "FK_adc55b71068ce54eddd16b2a1d3" FOREIGN KEY (busena) REFERENCES public.sprendimo_busena(id_sprendimo_busena);


--
-- Name: kursas FK_b04c1ead57ae645bc994770441f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kursas
    ADD CONSTRAINT "FK_b04c1ead57ae645bc994770441f" FOREIGN KEY (sudetingumo_lygis) REFERENCES public.sudetingumo_lygis(id_sudetingumo_lygis);


--
-- Name: atsakymas FK_b24d1f76f2d889151207c1b5b73; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atsakymas
    ADD CONSTRAINT "FK_b24d1f76f2d889151207c1b5b73" FOREIGN KEY (fk_testo_bandymas) REFERENCES public.testo_bandymas(id_testo_bandymas) ON DELETE CASCADE;


--
-- Name: gautas_apdovanojimas FK_b2be207a5b74dd8e804b5838d13; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gautas_apdovanojimas
    ADD CONSTRAINT "FK_b2be207a5b74dd8e804b5838d13" FOREIGN KEY (fk_studentas) REFERENCES public.studentas(id_naudotojas) ON DELETE CASCADE;


--
-- Name: uzsiemimas FK_bd370a91a27b7a334396e1718bf; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.uzsiemimas
    ADD CONSTRAINT "FK_bd370a91a27b7a334396e1718bf" FOREIGN KEY (fk_kursas) REFERENCES public.kursas(id_kursas) ON DELETE CASCADE;


--
-- Name: studento_kategorija FK_c7e1aec6680ab3a3cbdfe499d09; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.studento_kategorija
    ADD CONSTRAINT "FK_c7e1aec6680ab3a3cbdfe499d09" FOREIGN KEY (fk_kategorija) REFERENCES public.kategorija(id_kategorija) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: kurso_kategorija FK_c8bd6b2c868e34b3ac3b95e9a3f; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.kurso_kategorija
    ADD CONSTRAINT "FK_c8bd6b2c868e34b3ac3b95e9a3f" FOREIGN KEY (fk_kursas) REFERENCES public.kursas(id_kursas) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: sertifikatas FK_cea73299c80b298c70cd3b6f768; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sertifikatas
    ADD CONSTRAINT "FK_cea73299c80b298c70cd3b6f768" FOREIGN KEY (fk_kursas) REFERENCES public.kursas(id_kursas) ON DELETE CASCADE;


--
-- Name: dalyvis FK_d25c0a6b15f2569b0414a0af613; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dalyvis
    ADD CONSTRAINT "FK_d25c0a6b15f2569b0414a0af613" FOREIGN KEY (fk_studentas) REFERENCES public.studentas(id_naudotojas) ON DELETE CASCADE;


--
-- Name: testo_bandymas FK_ef21111056625a0173f69cd4d8d; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.testo_bandymas
    ADD CONSTRAINT "FK_ef21111056625a0173f69cd4d8d" FOREIGN KEY (fk_studentas) REFERENCES public.studentas(id_naudotojas) ON DELETE CASCADE;


--
-- Name: sprendimas FK_fb389ff2a186f3133da74e616d3; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sprendimas
    ADD CONSTRAINT "FK_fb389ff2a186f3133da74e616d3" FOREIGN KEY (fk_studentas) REFERENCES public.studentas(id_naudotojas) ON DELETE CASCADE;


--
-- Name: dalyvis FK_ff410dc476c8c288319d629971b; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dalyvis
    ADD CONSTRAINT "FK_ff410dc476c8c288319d629971b" FOREIGN KEY (busena) REFERENCES public.registracijos_busena(id_registracijos_busena);


--
-- PostgreSQL database dump complete
--

\unrestrict QrG2ymoyfnfQBnDtGAuIJqoFnQXV0G4XmHnoscfmKe7KLxg69gChfcqKellXglo


CREATE TABLE IF NOT EXISTS public.portfolio_content (
  id text PRIMARY KEY CHECK (id = 'main'),
  content jsonb NOT NULL CHECK (jsonb_typeof(content) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.portfolio_content ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.portfolio_content FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.portfolio_content TO anon, authenticated;
GRANT UPDATE ON TABLE public.portfolio_content TO authenticated;

DROP POLICY IF EXISTS "Portfolio content is publicly readable" ON public.portfolio_content;
CREATE POLICY "Portfolio content is publicly readable"
  ON public.portfolio_content
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Only the portfolio admin can update content" ON public.portfolio_content;
CREATE POLICY "Only the portfolio admin can update content"
  ON public.portfolio_content
  FOR UPDATE
  TO authenticated
  USING (lower(coalesce(auth.jwt() ->> 'email', '')) = 'jcomendador120@gmail.com')
  WITH CHECK (lower(coalesce(auth.jwt() ->> 'email', '')) = 'jcomendador120@gmail.com');

INSERT INTO public.portfolio_content (id, content)
VALUES (
  'main',
  $portfolio$
  {
    "profile": {
      "name": "Jay",
      "fullName": "Jay Comendador",
      "role": "Freelance Full Stack Developer",
      "experience": "4 Years",
      "clients": 3,
      "intro": "Full-stack developer building modern, responsive, user-friendly web applications with React.js, Node.js, and MongoDB.",
      "about": "I'm a 21-year-old developer from Calbayog City, Samar, and a 4th-year college student taking Bachelor of Science in Information Technology (BSIT) at Northwest Samar State University (NWSSU). I build applications with the MERN stack and AI-assisted tools, focusing on clean UI design, simple and efficient code, and user-friendly experiences.",
      "languages": "JavaScript, React, Node.js, MongoDB, HTML, CSS, PHP, MySQL",
      "email": "jcomendador120@gmail.com",
      "phone": "+63 962 631 7088",
      "location": "Calbayog City, Samar, Philippines",
      "portrait": "/ako%20ini.png",
      "resume": "/resume.pdf"
    },
    "skills": {
      "frontend": ["HTML5", "CSS3", "React.js", "React Native"],
      "backend": ["Node.js", "REST APIs", "MySQL", "PHP", "MongoDB"],
      "fullStack": ["MERN Stack"],
      "tools": ["Figma", "Git/GitHub"],
      "programmingLanguages": {"Java": 50, "Python": 50},
      "skillLevels": {"JavaScript": 70, "React": 70, "Node.js": 65, "MongoDB": 70, "HTML": 85, "CSS": 80, "PHP": 55, "MySQL": 80},
      "arsenalLevels": {"MERN Stack": 70, "HTML5": 85, "CSS3": 80, "React.js": 70, "Node.js": 65, "React Native": 50, "REST APIs": 50, "Git/GitHub": 46, "Figma": 49, "MySQL": 80, "PHP": 55, "MongoDB": 70}
    },
    "projects": [
      {"id": "ligtas-calbayog", "name": "Ligtas Calbayog", "detail": "Calbayog safety project.", "url": "https://ligtascalbayog.com", "image": "/ligtas.png", "status": "", "technologies": ""},
      {"id": "alerto-calbayog", "name": "AlertoCalbayog", "detail": "Emergency response system", "url": "https://alertocalbayog.com", "image": "asset:alertocalbayog", "status": "Live", "technologies": "React, Node.js, MongoDB"},
      {"id": "fpop-healthhub", "name": "FPOP HealthHub", "detail": "Clinic management platform", "url": "https://fpopclinic.com", "image": "asset:fpopclinic", "status": "In progress", "technologies": "React, Express, MongoDB"},
      {"id": "ayskeopi-kiosk", "name": "Ayskeopi Kiosk", "detail": "Coffee ordering kiosk system", "url": "https://ayskeopi-kios.vercel.app/", "image": "/ayskeopikiosk.png", "status": "Complete", "technologies": "JavaScript, HTML, CSS"},
      {"id": "crms", "name": "CRMS", "detail": "Room maintenance system", "url": "https://crms-rho-weld.vercel.app/", "image": "asset:crms", "status": "Complete", "technologies": "PHP, MySQL, Bootstrap"}
    ],
    "services": [
      {"id": "web-frontend", "title": "Web Frontend", "description": "Responsive, accessible websites built to look sharp and work smoothly on every screen.", "icon": "monitor", "tags": ["Web design", "Development", "Responsive"]},
      {"id": "app-development", "title": "App Development", "description": "Mobile app interfaces and features shaped around real user needs and a simple experience.", "icon": "smartphone", "tags": ["Mobile UI", "App development", "Usability"]},
      {"id": "figma-prototypes", "title": "Figma Prototypes", "description": "Clickable Figma prototypes that make ideas easy to explore, review, and validate before development.", "icon": "penTool", "tags": ["Wireframes", "UI/UX", "Prototype"]},
      {"id": "product-thinking", "title": "Product Thinking", "description": "Thoughtful interface decisions that make digital products clear, useful, and easy to navigate.", "icon": "layers", "tags": ["User focused", "Clear flows", "Polished UI"]}
    ],
    "certificates": [
      {"id": "achievement", "title": "Achievement", "issuer": "", "issued": "", "credentialUrl": "", "fileName": "achievment.jpg", "fileType": "image/jpeg", "fileData": "/achievment.jpg"},
      {"id": "own-it-ccis-ip-bootcamp-2026", "title": "OWN IT: CCIS Intellectual Property Bootcamp", "issuer": "Northwest Samar State University — CCIS", "issued": "2026-09", "credentialUrl": "", "fileName": "c1.jpg", "fileType": "image/jpeg", "fileData": "/c1.jpg"},
      {"id": "ccis-research-seminar-capstone-2026", "title": "Research Seminar: Foundation of Capstone Projects", "issuer": "Northwest Samar State University, College of Computing and Information Sciences", "issued": "2026-02", "credentialUrl": "", "fileName": "c2.jpg", "fileType": "image/jpeg", "fileData": "/c2.jpg"}
    ],
    "socials": [
      {"id": "github", "label": "GitHub", "detail": "jaycomendador", "url": "https://github.com/jaycomendador", "icon": "github"},
      {"id": "email", "label": "Email", "detail": "Jcomendador120@gmail.com", "url": "https://mail.google.com/mail/?view=cm&fs=1&to=Jcomendador120%40gmail.com", "icon": "email"},
      {"id": "phone", "label": "Phone", "detail": "+63 962 631 7088", "url": "tel:+639626317088", "icon": "phone"},
      {"id": "facebook", "label": "Facebook", "detail": "Connect with me", "url": "https://www.facebook.com/jay.comendador.92", "icon": "facebook"},
      {"id": "linkedin", "label": "LinkedIn", "detail": "Connect with me", "url": "https://www.linkedin.com/in/jay-comendador-b81074313", "icon": "linkedin"},
      {"id": "instagram", "label": "Instagram", "detail": "@mr_yajz", "url": "https://www.instagram.com/mr_yajz/?hl=en", "icon": "instagram"}
    ]
  }
  $portfolio$::jsonb
)
ON CONFLICT (id) DO NOTHING;

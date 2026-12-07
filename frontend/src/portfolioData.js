import alertoCalbayogImage from './assets/alertocalbayog.png';
import crmsImage from './assets/CMRS.png';
import fpopClinicImage from './assets/fpopclinic.png';

export const portfolioContent = {
  name: 'Jay',
  fullName: 'Jay Comendador',
  role: 'Freelance Full Stack Developer',
  experience: '4 Years',
  projects: '5',
  clients: '3',
  intro: 'Full-stack developer building modern, responsive, user-friendly web applications with React.js, Node.js, and MongoDB.',
  about: "I'm a 21-year-old developer from Calbayog City, Samar, and a 4th-year college student taking Bachelor of Science in Information Technology (BSIT) at Northwest Samar State University (NWSSU). I build applications with the MERN stack and AI-assisted tools, focusing on clean UI design, simple and efficient code, and user-friendly experiences.",
  languages: 'JavaScript, React, Node.js, MongoDB, HTML, CSS, PHP, MySQL',
  skillLevels: { JavaScript: 70, React: 70, 'Node.js': 65, MongoDB: 70, HTML: 85, CSS: 80, PHP: 55, MySQL: 80 },
  programmingLanguageLevels: { Java: 50, Python: 50 },
  arsenalLevels: { 'MERN Stack': 70, HTML5: 85, CSS3: 80, 'React.js': 70, 'Node.js': 65, 'React Native': 50, 'REST APIs': 50, 'Git/GitHub': 46, Figma: 49, MySQL: 80, PHP: 55, MongoDB: 70 },
  email: 'jcomendador120@gmail.com',
  location: 'Calbayog City, Samar, Philippines',
};

export const portfolioProjects = [
  { id: 'ligtas-calbayog', name: 'Ligtas Calbayog', detail: 'Calbayog safety project.', url: 'https://ligtascalbayog.com', image: '/ligtas.png' },
  { id: 'alerto-calbayog', name: 'AlertoCalbayog', detail: 'Emergency response system', status: 'Live', url: 'https://alertocalbayog.com', technologies: 'React, Node.js, MongoDB', image: alertoCalbayogImage },
  { id: 'fpop-healthhub', name: 'FPOP HealthHub', detail: 'Clinic management platform', status: 'In progress', url: 'https://fpopclinic.com', technologies: 'React, Express, MongoDB', image: fpopClinicImage },
  { id: 'ayskeopi-kiosk', name: 'Ayskeopi Kiosk', detail: 'Coffee ordering kiosk system', status: 'Complete', url: 'https://ayskeopi-kios.vercel.app/', technologies: 'JavaScript, HTML, CSS', image: '/ayskeopikiosk.png' },
  { id: 'crms', name: 'CRMS', detail: 'Room maintenance system', status: 'Complete', url: 'https://crms-rho-weld.vercel.app/', technologies: 'PHP, MySQL, Bootstrap', image: crmsImage },
];

export const portfolioCertificates = [
  {
    id: 'achievement', title: 'Achievement', issuer: '', issued: '', credentialUrl: '', isHardcoded: true,
    fileName: 'achivement.jpg', fileType: 'image/jpeg', fileData: '/achivement.jpg',
  },
  {
    id: 'own-it-ccis-ip-bootcamp-2026', title: 'OWN IT: CCIS Intellectual Property Bootcamp',
    issuer: 'Northwest Samar State University — CCIS', issued: '2026-09', credentialUrl: '', isHardcoded: true,
    fileName: 'c1.jpg', fileType: 'image/jpeg', fileData: '/c1.jpg',
  },
  {
    id: 'ccis-research-seminar-capstone-2026', title: 'Research Seminar: Foundation of Capstone Projects',
    issuer: 'Northwest Samar State University, College of Computing and Information Sciences', issued: '2026-02',
    credentialUrl: '', isHardcoded: true, fileName: 'c2.jpg', fileType: 'image/jpeg', fileData: '/c2.jpg',
  },
];

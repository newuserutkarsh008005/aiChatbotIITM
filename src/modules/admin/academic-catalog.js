export const academicCatalog = {
  programs: [
    {
      code: 'DS',
      name: 'Data Science & Applications',
      levels: [
        {
          code: 'FOUNDATION',
          name: 'Foundation',
          subjects: [
            { code: 'BSMA1001', name: 'Maths 1' },
            { code: 'BSMA1002', name: 'Stats 1' },
            { code: 'BSCS1001', name: 'CT' },
            { code: 'BSHS1001', name: 'English 1' },
            { code: 'BSMA1003', name: 'Maths 2' },
            { code: 'BSMA1004', name: 'Stats 2' },
            { code: 'BSCS1002', name: 'Python' },
            { code: 'BSHS1002', name: 'English 2' }
          ]
        },
        {
          code: 'DIPLOMA_PROGRAMMING',
          name: 'Diploma in Programming',
          subjects: [
            { code: 'BSCS2001', name: 'DBMS' },
            { code: 'BSCS2002', name: 'PDSA' },
            { code: 'BSCS2003', name: 'MAD 1' },
            { code: 'BSCS2005', name: 'Java' },
            { code: 'BSCS2006', name: 'MAD 2' },
            { code: 'BSSE2001', name: 'Sys Cmds' }
          ]
        },
        {
          code: 'DIPLOMA_DATA_SCIENCE',
          name: 'Diploma in Data Science',
          subjects: [
            { code: 'BSCS2004', name: 'MLF' },
            { code: 'BSMS2001', name: 'BDM' },
            { code: 'BSCS2007', name: 'MLT' },
            { code: 'BSCS2008', name: 'MLP' },
            { code: 'BSSE2002', name: 'TDS' }
          ]
        },
        {
          code: 'DEGREE',
          name: 'Degree',
          subjects: [
            { code: 'BSCS3001', name: 'SE' },
            { code: 'BSCS3002', name: 'ST' },
            { code: 'BSCS3003', name: 'AI' },
            { code: 'BSCS3004', name: 'DL' },
            { code: 'BSGN3001', name: 'SPG' },
            { code: 'BSMS3002', name: 'MR' },
            { code: 'BSCS3005', name: 'C' },
            { code: 'BSMS3033', name: 'MGMT Econ' },
            { code: 'BSCS3021', name: 'TOC' },
            { code: 'BSCS4022', name: 'OS' },
            { code: 'BSCS4024', name: 'CN' },
            { code: 'BSMA3001', name: 'Discrete Maths' }
          ]
        }
      ]
    }
  ],
  contentCategories: [
    { code: 'QUIZ_1', label: 'Quiz 1', documentType: 'QUIZ' },
    { code: 'QUIZ_2', label: 'Quiz 2', documentType: 'QUIZ' },
    { code: 'OPPE', label: 'OPPE', documentType: 'QUIZ' },
    { code: 'END_TERM', label: 'End Term', documentType: 'END_TERM' },
    { code: 'NOTES', label: 'Notes', documentType: 'NOTES' }
  ]
};

export function getCatalogSubject(programCode, levelCode, subjectCode) {
  const program = academicCatalog.programs.find(item => item.code === programCode);
  const level = program?.levels.find(item => item.code === levelCode);
  const subject = level?.subjects.find(item => item.code === subjectCode);
  return subject ? { program, level, subject } : null;
}

export function getContentCategory(categoryCode) {
  return academicCatalog.contentCategories.find(item => item.code === categoryCode) || null;
}
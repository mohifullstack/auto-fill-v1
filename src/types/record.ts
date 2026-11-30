export interface AutofillRecord {
  id?: number | string;
  mobile: string;
  name: string;
  name_bn: string;
  father: string;
  father_bn: string;
  mother: string;
  mother_bn: string;
  dob: string | null;
  religion: string;
  gender: string;
  marital_status: string;
  spouse_name: string;
  quota: string;
  dep_status: string;
  email: string;
  nid: string;
  nid_no: string;
  breg: string;
  breg_no: string;
  passport: string;
  passport_no: string;
  present_careof: string;
  present_village: string;
  present_district: string;
  present_upazila: string;
  present_post: string;
  present_postcode: string;
  is_permanent_same: string;
  permanent_careof: string;
  permanent_village: string;
  permanent_district: string;
  permanent_upazila: string;
  permanent_post: string;
  permanent_postcode: string;
  ssc_exam: string;
  ssc_board: string;
  ssc_roll: string;
  ssc_reg: string;
  ssc_group: string;
  ssc_year: string;
  ssc_result_type: string;
  ssc_result: string;
  hsc_exam: string;
  hsc_board: string;
  hsc_roll: string;
  hsc_reg: string;
  hsc_group: string;
  hsc_year: string;
  hsc_result_type: string;
  hsc_result: string;
  gra_exam: string;
  gra_subject: string;
  gra_institute: string;
  gra_year: string;
  gra_duration: string;
  gra_result_type: string;
  gra_result: string;
  mas_exam: string;
  mas_subject: string;
  mas_institute: string;
  mas_year: string;
  mas_duration: string;
  mas_result_type: string;
  mas_result: string;
  custom_fields: Record<string, string>;
  created_at?: string;
}

export type RecordFields = Omit<AutofillRecord, "id" | "created_at">;
export type FieldControl = "text" | "email" | "date" | "select" | "radio" | "checkbox";

export interface RecordFieldDefinition {
  key: keyof RecordFields;
  label: string;
  control?: FieldControl;
  options?: string[];
  required?: boolean;
}

export interface RecordSection {
  title: string;
  collapsible?: boolean;
  fields: RecordFieldDefinition[];
}

export const BANGLADESH_DISTRICTS = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura",
  "Brahmanbaria", "Chandpur", "Chattogram", "Chuadanga", "Cox's Bazar",
  "Cumilla", "Dhaka", "Dinajpur", "Faridpur", "Feni", "Gaibandha",
  "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore", "Jhalokati",
  "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna", "Kishoreganj",
  "Kurigram", "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur", "Magura",
  "Manikganj", "Meherpur", "Moulvibazar", "Munshiganj", "Mymensingh",
  "Naogaon", "Narail", "Narayanganj", "Narsingdi", "Natore",
  "Netrokona", "Nilphamari", "Noakhali", "Pabna", "Panchagarh",
  "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi", "Rangamati", "Rangpur",
  "Satkhira", "Shariatpur", "Sherpur", "Sirajganj", "Sunamganj", "Sylhet",
  "Tangail", "Thakurgaon", "Chapainawabganj",
];

export const BOARD_OPTIONS = [
  "Barishal", "Chattogram", "Cumilla", "Dhaka", "Dinajpur", "Jashore",
  "Madrasah", "Mymensingh", "Rajshahi", "Sylhet", "DIBS (Dhaka)",
  "Open University", "Edexcel International", "Cambridge International - IGCE",
  "Pharmacy Council of Bangladesh", "The State Medical Faculty of Bangladesh",
  "Bangladesh Technical Education Board (BTEB)", "Other",
];

export const YEARS = Array.from({ length: 23 }, (_, index) => String(2026 - index));
const RESULT_OPTIONS = [
  "GPA(out of 5)", "GPA(out of 4)", "1st Division", "2nd Division",
  "3rd Division", "Passed",
];
const CLASS_RESULT_OPTIONS = [
  "1st Class", "2nd Class", "3rd Class", "CGPA(out of 4)",
  "CGPA(out of 5)", "Passed",
];

const sscGroups = [
  "Science", "Humanities", "Business Studies", "Commerce", "General",
  "Computer and Information Technology", "Electrical Maintenance Works",
  "General Electrical Works", "Civil Construction", "Other",
];
const hscGroups = [
  "Science", "Humanities", "Business Studies", "Commerce", "General",
  "Computer and Information Technology", "General Electrical Works",
  "Civil Construction", "Refrigeration and Air Conditioning",
  "Welding and Fabrication", "Automotive",
  "Electronic Control and Communication", "Other",
];

export const RECORD_SECTIONS: RecordSection[] = [
  {
    title: "Personal Information",
    fields: [
      { key: "mobile", label: "Mobile (Unique ID) *", required: true },
      { key: "name", label: "Name (EN) *", required: true },
      { key: "name_bn", label: "Name (BN) *", required: true },
      { key: "father", label: "Father's Name (EN) *", required: true },
      { key: "father_bn", label: "Father's Name (BN) *", required: true },
      { key: "mother", label: "Mother's Name (EN) *", required: true },
      { key: "mother_bn", label: "Mother's Name (BN) *", required: true },
      { key: "dob", label: "Date of Birth *", control: "date", required: true },
      {
        key: "religion", label: "Religion *", control: "select", required: true,
        options: ["Islam", "Hinduism", "Christianity", "Buddhism", "Other"],
      },
      {
        key: "gender", label: "Gender *", control: "select", required: true,
        options: ["Male", "Female", "Third Gender"],
      },
      {
        key: "marital_status", label: "Marital Status *", control: "select", required: true,
        options: ["Single", "Married"],
      },
      { key: "spouse_name", label: "Spouse Name" },
      {
        key: "quota", label: "Quota *", control: "select", required: true,
        options: [
          "Not Applicable", "Child of Freedom Fighter",
          "Child of Martyred Freedom Fighter", "Child of War Heroine (Birangana)",
          "Physically Challenged", "Ethnic Minority", "Third Gender",
          "Freedom Fighter", "Orphan", "Tribal", "Ansar-VDP",
          "Physically Handicapped",
        ],
      },
      {
        key: "dep_status", label: "Departmental Status *", control: "select", required: true,
        options: [
          "Not Applicable", "Govt. Employee", "Semi Govt. Employee",
          "Autonomous", "Departmental Candidate",
        ],
      },
      { key: "email", label: "Email *", control: "email", required: true },
    ],
  },
  {
    title: "Identity Documents",
    fields: [
      { key: "nid", label: "NID", control: "select", options: ["No", "Yes"] },
      { key: "nid_no", label: "NID No" },
      { key: "breg", label: "Birth Registration", control: "select", options: ["No", "Yes"] },
      { key: "breg_no", label: "Registration No" },
      { key: "passport", label: "Passport", control: "select", options: ["No", "Yes"] },
      { key: "passport_no", label: "Passport No" },
    ],
  },
  {
    title: "Present Address",
    fields: [
      { key: "present_careof", label: "Care of *", required: true },
      { key: "present_village", label: "Village / Town *", required: true },
      {
        key: "present_district", label: "District *", control: "select",
        options: BANGLADESH_DISTRICTS, required: true,
      },
      { key: "present_upazila", label: "Upazila *", required: true },
      { key: "present_post", label: "Post Office *", required: true },
      { key: "present_postcode", label: "Post Code *", required: true },
    ],
  },
  {
    title: "Permanent Address",
    fields: [
      { key: "is_permanent_same", label: "Same as Present Address?", control: "checkbox" },
      { key: "permanent_careof", label: "Care of *", required: true },
      { key: "permanent_village", label: "Village / Town *", required: true },
      {
        key: "permanent_district", label: "District *", control: "select",
        options: BANGLADESH_DISTRICTS, required: true,
      },
      { key: "permanent_upazila", label: "Upazila *", required: true },
      { key: "permanent_post", label: "Post Office *", required: true },
      { key: "permanent_postcode", label: "Post Code *", required: true },
    ],
  },
  {
    title: "Education - SSC / Equivalent",
    fields: [
      {
        key: "ssc_exam", label: "Examination", control: "select",
        options: ["S.S.C", "Dakhil", "S.S.C Vocational", "O Level/Cambridge", "S.S.C Equivalent", "Dakhil Vocational"],
      },
      { key: "ssc_board", label: "Board", control: "select", options: BOARD_OPTIONS },
      { key: "ssc_roll", label: "Roll No" },
      { key: "ssc_reg", label: "Registration No" },
      { key: "ssc_group", label: "Group / Subject", control: "select", options: sscGroups },
      { key: "ssc_year", label: "Passing Year", control: "select", options: YEARS },
      { key: "ssc_result_type", label: "Result Type", control: "select", options: RESULT_OPTIONS },
      { key: "ssc_result", label: "Result" },
    ],
  },
  {
    title: "Education - HSC / Equivalent",
    fields: [
      {
        key: "hsc_exam", label: "Examination", control: "select",
        options: [
          "H.S.C", "Alim", "Business Management", "Diploma-in-Engineering",
          "A Level/Sr. Cambridge", "H.S.C Equivalent", "Diploma in Medical Technology",
          "H.S.C Vocational", "H.S.C (BM)", "Diploma in Pharmacy",
        ],
      },
      { key: "hsc_board", label: "Board", control: "select", options: BOARD_OPTIONS },
      { key: "hsc_roll", label: "Roll No" },
      { key: "hsc_reg", label: "Registration No" },
      { key: "hsc_group", label: "Group / Subject", control: "select", options: hscGroups },
      { key: "hsc_year", label: "Passing Year", control: "select", options: YEARS },
      { key: "hsc_result_type", label: "Result Type", control: "select", options: RESULT_OPTIONS },
      { key: "hsc_result", label: "Result" },
    ],
  },
  {
    title: "Education - Graduation / Equivalent",
    fields: [
      {
        key: "gra_exam", label: "Exam / Degree", control: "select",
        options: [
          "B.Sc Engineering", "B.Sc in Agricultural Science", "M.B.B.S./B.D.S",
          "Honors", "Pass Course", "Fazil", "B.B.A", "Graduation Equivalent",
        ],
      },
      { key: "gra_subject", label: "Subject / Degree" },
      { key: "gra_institute", label: "University / Institute" },
      { key: "gra_year", label: "Passing Year", control: "select", options: YEARS },
      { key: "gra_duration", label: "Course Duration", control: "select", options: ["03 Years", "04 Years", "05 Years"] },
      { key: "gra_result_type", label: "Result Type", control: "select", options: CLASS_RESULT_OPTIONS },
      { key: "gra_result", label: "Result" },
    ],
  },
  {
    title: "Education - Masters / Equivalent",
    fields: [
      {
        key: "mas_exam", label: "Exam / Degree", control: "select",
        options: ["M.A", "M.S.S", "M.Sc", "M.Com", "M.B.A", "L.L.M", "Kamil", "Masters Equivalent"],
      },
      { key: "mas_subject", label: "Subject / Degree" },
      { key: "mas_institute", label: "University / Institute" },
      { key: "mas_year", label: "Passing Year", control: "select", options: YEARS },
      { key: "mas_duration", label: "Course Duration", control: "select", options: ["01 Year", "1.5 Years", "02 Years", "2.5 Years", "03 Years", "3+ Years"] },
      { key: "mas_result_type", label: "Result Type", control: "select", options: CLASS_RESULT_OPTIONS },
      { key: "mas_result", label: "Result" },
    ],
  },
];

export const RECORD_FIELDS = RECORD_SECTIONS.flatMap((section) => section.fields);

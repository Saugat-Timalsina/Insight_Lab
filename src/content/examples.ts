export const examples = [
  {
    id: "garden",
    name: "Community garden",
    file: "community-garden.csv",
    tag: "Start here",
    description: "A clean introduction to measurements, groups, dates, and identifiers.",
    characteristics:
      "24 fictional plots; complete rows; padded plot codes; three planting groups.",
  },
  {
    id: "messy",
    name: "After-school workshop",
    file: "workshop-messy.csv",
    tag: "Investigate missingness",
    description:
      "Look at blanks, repeated records, and different ways of entering a value.",
    characteristics:
      "16 fictional attendance records; blank cells, exact duplicates, mixed formats, and literal NA.",
  },
  {
    id: "representation",
    name: "Neighborhood travel",
    file: "travel-representation.csv",
    tag: "Question the sample",
    description:
      "Compare an unusual journey with the way the fictional sample was assembled.",
    characteristics:
      "40 fictional trips; 36 from one area; one high travel time. Not a population estimate.",
  },
] as const;

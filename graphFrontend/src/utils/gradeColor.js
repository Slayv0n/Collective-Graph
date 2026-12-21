export const getGradeColor = (grade) => {
    if (grade <= 2) return 'red';
    if (grade <= 4) return 'orange';
    if (grade <= 6) return 'grey';
    if (grade <= 8) return 'cyan';
    return 'blue';
};
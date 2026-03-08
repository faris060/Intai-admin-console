const photoPath = "/faces/20260208_040842_c6ec0ae3d44a4032b08fefcd44953ee0.jpg";

function transform(photo) {
    if (photo) {
        let cleanPath = photo.replace(/\\/g, '/');

        console.log('Clean Path:', cleanPath);

        if (cleanPath.includes('saved_faces') || cleanPath.includes('faces')) {
            const filename = cleanPath.split('/').pop();
            console.log('Filename:', filename);

            if (cleanPath.includes('/faces/')) {
                const relativePath = cleanPath.substring(cleanPath.indexOf('/faces/'));
                console.log('Relative Path:', relativePath);
                photo = `/api/images${relativePath}`;
            } else {
                photo = `/api/images/faces/${filename}`;
            }
        } else if (cleanPath.startsWith('/')) {
            photo = `/api/images${cleanPath}`;
        }
    }
    return photo;
}

const result = transform(photoPath);
console.log('Result:', result);

export default function Footer() {
    return (
        <footer className="bg-gray-50 dark:bg-dark-800 text-center text-gray-600 dark:text-gray-400 py-3 mt-5 border-t border-gray-200 dark:border-gray-700">
            <div className="container mx-auto px-4">
                <small>&copy; {new Date().getFullYear()} TaskManagerPro. All rights reserved.</small>
            </div>
        </footer>
    );
}
